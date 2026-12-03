/* Downton Abbey (Highclere Castle) Voxel — main application (the Minest voxel engine, as used by the Neuschwanstein world):
   renderer, sky / day-night, Milford Lake, the far downs, player (walk / fly / tour), doors and seats, visitors on the paths, sheep in the
   park, lights inside the house (chandeliers and fires burn day and night), the mesh props (props.js), UI. No per-block building: the
   house, its furniture and the land are whole modules made by world.js; E opens doors and sits down. */
(function () {
  'use strict';
  const VW = window.DAWorld, B = VW.B;
  const CH = 32;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const rr = (a, b) => a + Math.random() * (b - a);
  const pickOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const V3 = THREE.Vector3;
  const qs = new URLSearchParams(location.search);
  const EMBED = !!window.__daEmbed;
  const isTouch = ('ontouchstart' in window) || matchMedia('(pointer:coarse)').matches;
  if (isTouch) document.body.classList.add('touch');
  /* visual v2 (art direction of this world): golden hour first, the editing light, exposure, aerial-perspective fog (density, ground, height scale) */
  const V2 = { t0: 18.1, editT: 17.3, exposure: 1.0, fog: 0.00085, fogH: [40, 240], sun: 1.0, hemi: 1.25, glow: 0.9, cloud: 0.4, bounce: 0x8a8a56, grade: [0.84, 1.0, 0.97, 0.92] };
  const LOWQ = qs.get('q') === 'low';

  /* ================= renderer / scene ================= */
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
  const wantShadow = qs.get('q') !== 'low' && !(isTouch && qs.get('shadow') !== '1');
  renderer.shadowMap.enabled = wantShadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;   /* visual v2: sRGB output and ACES filmic tone mapping (every colour is linearised: linearize) */
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = V2.exposure;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbcdcf4, 0.0011);
  /* ---- visual v2: linear light ----
   * Every hand-picked colour, texture and vertex colour is sRGB; linearize() turns materials, maps, vertex and instance colours into
   * linear light once (new ones are picked up every second). Fog-lit materials get fogHook: aerial perspective with a height falloff
   * (thicker in the valley than up a hill) and a warm glow toward a low sun, mixed before the tone mapping like the sky. */
  const FOGU = { uSunW: { value: new V3(0, 1, 0) }, uFogSun: { value: new THREE.Color(0, 0, 0) }, uFogH: { value: new THREE.Vector2(V2.fogH[0], V2.fogH[1]) } };
  const FOG_V = '#ifdef USE_FOG\n#ifdef USE_INSTANCING\n vFogW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vFogW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif\n#endif\n';
  const FOG_P = '#ifdef USE_FOG\nvarying vec3 vFogW; uniform vec3 uSunW; uniform vec3 uFogSun; uniform vec2 uFogH;\n#endif\n';
  const FOG_F = '#ifdef USE_FOG\n { vec3 fd = vFogW - cameraPosition; float fl = length(fd); fd /= max(fl, 0.001);\n'
    + '   float hy = max(0.0, 0.5 * (vFogW.y + cameraPosition.y) - uFogH.x); float dn = fogDensity * exp(-hy / uFogH.y);\n'
    + '   float ff = 1.0 - exp(-dn * dn * fl * fl);\n'
    + '   gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uFogSun * pow(max(dot(fd, uSunW), 0.0), 6.0), ff); }\n#endif\n';
  function fogHook(sh) {
    if (sh.fragmentShader.indexOf('#include <tonemapping_fragment>') < 0 || sh.vertexShader.indexOf('#include <fog_vertex>') < 0) return;
    Object.assign(sh.uniforms, FOGU);
    sh.vertexShader = sh.vertexShader.replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\n#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif').replace('#include <fog_vertex>', '#include <fog_vertex>\n' + FOG_V);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + FOG_P).replace('#include <tonemapping_fragment>', FOG_F + '#include <tonemapping_fragment>').replace('#include <fog_fragment>', '');
  }
  function voxHook(sh) {   // the voxel chunks: colours stored as sqrt(linear) (mesher.js), squared back here
    fogHook(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n vColor *= color;\n#endif');
    const G = V2.grade, f = (v) => v.toFixed(3);   // the world's grade: a little less saturation, a warmer, more olive green
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, ' + f(G[0]) + ') * vec3(' + f(G[1]) + ', ' + f(G[2]) + ', ' + f(G[3]) + ');');
  }
  const LIN = new WeakSet();
  const s2l = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  function linearize(root) {
    root.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
      if (!ms) return;
      let vox = false;
      for (const m of ms) {
        if (m.onBeforeCompile === voxHook) { vox = true; continue; }
        if (LIN.has(m) || m.isShaderMaterial) continue;
        LIN.add(m);
        if (m.color) m.color.convertSRGBToLinear();
        if (m.emissive) m.emissive.convertSRGBToLinear();
        if (m.specular) m.specular.convertSRGBToLinear();
        for (const k of ['map', 'emissiveMap']) { const t = m[k]; if (t && t.encoding !== THREE.sRGBEncoding) { t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; } }
        if (m.fog && !o.isSprite) m.onBeforeCompile = fogHook;
        m.needsUpdate = true;
      }
      const g = o.geometry, c = !vox && g && g.attributes && g.attributes.color;
      if (c && !LIN.has(c)) { LIN.add(c); if (c.array instanceof Float32Array) { for (let i = 0; i < c.array.length; i++) c.array[i] = s2l(c.array[i]); c.needsUpdate = true; } }
      const ic = o.isInstancedMesh && o.instanceColor;
      if (ic && !LIN.has(ic)) { LIN.add(ic); for (let i = 0; i < ic.array.length; i++) ic.array[i] = s2l(ic.array[i]); ic.needsUpdate = true; }
    });
  }
  // the sun by its height: colour temperature and strength (sRGB hex, linearised), art-directed rather than a straight blend
  const SUNK = [[-0.06, 0xff4a1a, 0.0], [0.0, 0xff6a2a, 0.6], [0.08, 0xff9450, 1.7], [0.2, 0xffb874, 2.5], [0.38, 0xffd6a6, 2.9], [0.65, 0xffecd8, 3.1], [1.01, 0xfff4ea, 3.1]]
    .map((k) => [k[0], new THREE.Color(k[1]).convertSRGBToLinear(), k[2]]);
  let sunI = 0;
  function sunKey(e, out) {
    let i = 0; while (i < SUNK.length - 2 && e >= SUNK[i + 1][0]) i++;
    const a = SUNK[i], b = SUNK[i + 1], f = Math.max(0, Math.min(1, (e - a[0]) / (b[0] - a[0])));
    out.copy(a[1]).lerp(b[1], f); sunI = (a[2] + (b[2] - a[2]) * f) * V2.sun; return sunI;
  }
  const bounceL = new THREE.Color(V2.bounce).convertSRGBToLinear(), candleL = new THREE.Color(1.0, 0.84, 0.6).convertSRGBToLinear(), candleGL = new THREE.Color(0.5, 0.38, 0.24).convertSRGBToLinear();
  const moonColL = new THREE.Color(0.5, 0.62, 1.0).convertSRGBToLinear(), fogSun = new THREE.Color();
  let farWater = null;
  function buildFarWater() {   // one sheet of water round the map: lakes and the rivers' run-out in the far land show through it
    const Rw = 4600, cx = world.W / 2, cz = world.D / 2, sh = new THREE.Shape();
    sh.moveTo(cx - Rw, -(cz - Rw)); sh.lineTo(cx + Rw, -(cz - Rw)); sh.lineTo(cx + Rw, -(cz + Rw)); sh.lineTo(cx - Rw, -(cz + Rw)); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(0, 0); hole.lineTo(world.W, 0); hole.lineTo(world.W, -world.D); hole.lineTo(0, -world.D); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    farWater = new THREE.Mesh(g, waterMat); farWater.position.y = VW.WATER_Y - 0.02; farWater.renderOrder = 5; farWater.frustumCulled = false; farWater.name = 'v2-far-water';
    scene.add(farWater);
  }
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 3000);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  /* ================= state ================= */
  let world = null, props = null;
  const S = { mode: 'tour', sit: null, time: parseFloat(qs.get('t')) || V2.t0, auto: qs.get('auto') === '1', shadows: wantShadow, tourT: 0, hudT: 0, lampT: 0, held: 0, locked: false, elapsed: 0 };
  const keys = Object.create(null);
  let consoleInput = {};   /* My World 71: the console's Walk in (as in Santorini) */
  const consoleControls = {
    input: function (next) { consoleInput = Object.assign({}, next); },
    stop: function () { consoleInput = {}; for (const k in keys) keys[k] = false; joy.x = joy.y = 0; touchBtn.jump = touchBtn.down = false; player.vel.set(0, 0, 0); }
  };
  const player = { pos: new V3(90.5, 22, 103.5), vel: new V3(), yaw: 0, pitch: 0.02, onGround: false, swim: false, fly: false, stepOff: 0, lastSpace: 0, climbT: 0 };
  const joy = { x: 0, y: 0 };
  const touchBtn = { jump: false, down: false };

  /* ================= lights ================= */
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x6a5a48, 0.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.castShadow = wantShadow;
  sun.shadow.mapSize.set(2048, 2048);
  const SH = 72;
  Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 420 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const lampLights = [];
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffc27a, 0, 20, 1.5); l.color.convertSRGBToLinear(); lampLights.push(l); scene.add(l); }
  let indoor = 0;   // 0 outside .. 1 inside (roof over the head): softer fog, a warmer fill

  /* ================= sky ================= */
  /* visual v2: the sky in linear light, tone-mapped like the scene: zenith-to-horizon gradient, the warm haze round a low sun (the
   * same term as the fog, so the far land melts into the horizon), sun disc and halo, soft drifting clouds lit from the sun side. */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    defines: { CLOUD_OCT: (isTouch || LOWQ) ? 3 : 5 },
    uniforms: {
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
      uFog: { value: new THREE.Color() }, uFogSun: FOGU.uFogSun, uTime: { value: 0 }, uDay: { value: 1 }, uNight: { value: 0 }, uSunVis: { value: 1 }, uCloud: { value: V2.cloud }
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFog; uniform vec3 uFogSun;',
      'uniform float uTime; uniform float uDay; uniform float uNight; uniform float uSunVis; uniform float uCloud; varying vec3 vDir;',
      'float hs(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }',
      'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }',
      'float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < CLOUD_OCT; i++) { s += a * vn(p); p = p * 2.07 + vec2(3.1, 1.7); a *= 0.5; } return s; }',
      'void main(){ vec3 d = normalize(vDir); float h = d.y;',
      ' float sd = max(dot(d, uSunDir), 0.0);',
      ' float t = pow(clamp(h, 0.0, 1.0), 0.3);',
      ' vec3 mid = vec3(dot(uHor, vec3(0.3, 0.5, 0.2))) * 0.7 + uTop * 0.4;',   // horizon, a pale band, then the blue (no muddy pink between)
      ' vec3 col = mix(mix(uHor, mid, smoothstep(0.0, 0.14, h)), uTop, pow(smoothstep(0.06, 0.75, h), 0.6));',
      ' col += uFogSun * (pow(sd, 6.0) * (1.0 - t) * (1.0 - t) * (1.0 - t) + pow(sd, 16.0) * 0.5);',
      ' col += uSunCol * (pow(sd, 40.0) * 0.45 + pow(sd, 500.0) * 2.5) * uSunVis;',
      ' col += uSunCol * smoothstep(0.99955, 0.9998, sd) * 24.0 * uSunVis;',
      ' if (h > 0.0) {',
      '  vec2 uv = d.xz / (h + 0.16) * 1.2 + vec2(uTime * 0.006, uTime * 0.002);',
      '  float c = fbm(uv * 1.5);',
      '  float cov = smoothstep(0.6 - uCloud * 0.25, 0.92 - uCloud * 0.18, c) * smoothstep(0.01, 0.16, h);',
      '  float c2 = fbm(uv * 1.5 + uSunDir.xz * 0.14);',
      '  float lit = clamp(0.6 + (c - c2) * 3.0, 0.0, 1.0);',
      '  vec3 shade = uHor * 0.5 + vec3(dot(uTop, vec3(0.3, 0.5, 0.2))) * 0.35;',
      '  vec3 bright = uHor * 0.55 + uTop * 0.15 + uSunCol * (0.5 + 1.6 * pow(sd, 4.0)) * uDay;',
      '  vec3 cc = mix(shade, bright, lit);',
      '  cc = mix(cc, uTop * 0.4 + vec3(0.004), uNight * 0.9);',
      '  col = mix(col, cc, cov * 0.9);',
      ' }',
      ' col = mix(col, uFog + uFogSun * pow(sd, 6.0), smoothstep(0.04, -0.02, h));',
      ' gl_FragColor = vec4(col, 1.0);',
      ' #include <tonemapping_fragment>',
      ' #include <encodings_fragment>',
      '}'
    ].join('\n')
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), skyMat);
  skyMesh.renderOrder = -10; skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  function pixelTex(size, fn) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); fn(x, size);
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  }
  const sunTex = pixelTex(16, (x) => {
    x.fillStyle = 'rgba(255,230,150,.35)'; x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#ffe9a0'; x.fillRect(2, 2, 12, 12);
    x.fillStyle = '#fffbe0'; x.fillRect(4, 4, 8, 8);
  });
  const moonTex = pixelTex(16, (x) => {
    x.fillStyle = '#dfe6f5'; x.fillRect(3, 3, 10, 10);
    x.fillStyle = '#c5cde0'; [[5, 5, 2, 2], [9, 7, 3, 2], [6, 10, 2, 2], [10, 10, 2, 2]].forEach((r) => x.fillRect(r[0], r[1], r[2], r[3]));
  });
  const sunSprite = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false }));
  const moonSprite = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }));
  sunSprite.renderOrder = moonSprite.renderOrder = -9; sunSprite.frustumCulled = moonSprite.frustumCulled = false;
  scene.add(sunSprite, moonSprite);

  const starGeo = new THREE.BufferGeometry();
  {
    const n = 1400, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let x, y, z, l;
      do { x = Math.random() * 2 - 1; y = Math.random(); z = Math.random() * 2 - 1; l = Math.hypot(x, y, z); } while (l > 1 || l < 0.2 || y < 0.04 * l);
      p[i * 3] = x / l * 1200; p[i * 3 + 1] = y / l * 1200; p[i * 3 + 2] = z / l * 1200;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  }
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -8; stars.frustumCulled = false;
  scene.add(stars);

  // Minecraft-style blocky clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const cloudMesh = (function () {
    const N = 24, CS = 16, TILE = N * CS;
    const hv = (x, y) => { x = ((x % N) + N) % N; y = ((y % N) + y * 0 + N) % N; let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; const a = hv(xi, yi), b = hv(xi + 1, yi), c = hv(xi, yi + 1), d = hv(xi + 1, yi + 1); return lerp(lerp(a, b, fx), lerp(c, d, fx), fy); };
    const cells = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = vn(i / 4, j / 4) * 0.7 + hv(i, j) * 0.3; if (v > 0.6) cells.push([i, j]); }
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CS, 5, CS), cloudMat, cells.length * 9);
    const m = new THREE.Matrix4(); let k = 0;
    for (let tz = -1; tz <= 1; tz++) for (let tx = -1; tx <= 1; tx++) for (const c of cells) {
      m.makeTranslation(tx * TILE + c[0] * CS, 0, tz * TILE + c[1] * CS); mesh.setMatrixAt(k++, m);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; mesh.userData.TILE = TILE;
    return mesh;
  })();
  cloudMesh.position.y = 140;
  scene.add(cloudMesh);

  // distant sea floor beyond the generated map
  const farFloor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x5f7e46 }));
  farFloor.rotation.x = -Math.PI / 2; farFloor.position.y = 36.4;
  scene.add(farFloor);
  farFloor.visible = false;   // visual v2: the far land (props.js buildLand) and the far water (buildFarWater) take its place

  /* ================= water ================= */
  /* visual v2 water: smooth moving ripples, Schlick fresnel toward the reflected sky (zenith-horizon gradient and the warm haze of a low
   * sun), a sharp sun glint, the body colour of the river / lake, the same aerial-perspective fog as the land; tone-mapped with the scene. */
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
      uFog: { value: new THREE.Color() }, uFogD: { value: 0.0036 }, uNight: { value: 0 }, uSunW: FOGU.uSunW, uFogSun: FOGU.uFogSun, uFogH: FOGU.uFogH
    },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: [
      'uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uDeep; uniform vec3 uShallow;',
      'uniform vec3 uFog; uniform float uFogD; uniform float uNight; uniform vec3 uSunW; uniform vec3 uFogSun; uniform vec2 uFogH;',
      'varying vec3 vW;',
      'float hs(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }',
      'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }',
      'void main(){',
      ' vec2 p = vW.xz; float t = uTime;',
      ' vec3 fd = vW - cameraPosition; float fl = length(fd); fd /= max(fl, 0.001);',
      ' float calm = 1.0 / (1.0 + fl * 0.012);',
      ' vec2 g = vec2(cos(p.x * 0.9 + p.y * 0.3 + t * 1.1), cos(p.y * 0.8 + p.x * 0.2 - t * 0.9)) * 0.045;',
      ' g += vec2(cos(p.x * 2.3 - p.y * 1.7 + t * 2.0), cos(p.y * 2.1 + p.x * 1.3 + t * 1.7)) * 0.025;',
      ' vec2 q = p * 1.6 + vec2(t * 0.35, t * 0.22); float e = 0.2, n0 = vn(q);',
      ' g += vec2(n0 - vn(q + vec2(e, 0.0)), n0 - vn(q + vec2(0.0, e))) / e * 0.05;',
      ' vec3 N = normalize(vec3(g.x * calm, 1.0, g.y * calm));',
      ' vec3 V = -fd; float cosT = max(dot(N, V), 0.0);',
      ' float fr = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);',
      ' vec3 Rf = reflect(fd, N); float ry = clamp(Rf.y, 0.0, 1.0);',
      ' float rs = max(dot(Rf, uSunW), 0.0);',
      ' vec3 sky = mix(uHor, uTop, pow(ry, 0.42)) + uFogSun * pow(rs, 6.0) * (1.0 - 0.8 * pow(ry, 0.42));',
      ' vec3 body = mix(uDeep, uShallow, 0.3 + 0.35 * n0);',
      ' vec3 shore = mix(body * 0.55, uFog, 0.35 * (1.0 - calm));',
      ' sky = mix(shore, sky, smoothstep(0.02, 0.16, ry));',
      ' fr = min(fr, 0.82);',
      ' vec3 col = mix(body, sky, fr);',
      ' float sp = max(dot(Rf, uSunDir), 0.0);',
      ' col += uSunCol * (pow(sp, 600.0) * 30.0 + pow(sp, 60.0) * 0.5) * (1.0 - uNight);',
      ' float a = mix(0.8, 0.98, fr);',
      ' float hy = max(0.0, 0.5 * (vW.y + cameraPosition.y) - uFogH.x); float dn = uFogD * exp(-hy / uFogH.y);',
      ' float ff = 1.0 - exp(-dn * dn * fl * fl);',
      ' col = mix(col, uFog + uFogSun * pow(max(dot(fd, uSunW), 0.0), 6.0), ff); a = mix(a, 1.0, ff);',
      ' gl_FragColor = vec4(col, a);',
      ' #include <tonemapping_fragment>',
      ' #include <encodings_fragment>',
      '}'
    ].join('\n')
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(56, 40), waterMat);   // the Bergsee (centred on the lake by the world at boot)
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.y = VW.WATER_Y; waterMesh.renderOrder = 5; waterMesh.frustumCulled = false;
  let lakeHW = 28, lakeHD = 20;
  const inLake = (x, z) => Math.abs(x - waterMesh.position.x) < lakeHW && Math.abs(z - waterMesh.position.z) < lakeHD;
  scene.add(waterMesh);

  /* ================= time of day ================= */
  const KEYS = [   // visual v2: hour, zenith, horizon, deep and shallow water (sRGB, linearised when sampled); golden hour 17.4 - 18.6
    [0, 0x040816, 0x0c1430, 0x03080e, 0x08161c],
    [5, 0x0a1232, 0x2a2a58, 0x050c12, 0x0c1c24],
    [6.2, 0x2c4a8a, 0xf2a074, 0x0c2228, 0x1e4448],
    [7.6, 0x4f8fd6, 0xf1d8b8, 0x10343a, 0x346a66],
    [11, 0x3f8ad8, 0xc8deef, 0x123a40, 0x3c7470],
    [15.5, 0x478ccc, 0xd9e0de, 0x12383e, 0x3a706c],
    [17.4, 0x4382c4, 0xf2d2a2, 0x14323a, 0x3e6660],
    [18.6, 0x3b6eb2, 0xf6ac6c, 0x142c34, 0x3a5652],
    [19.4, 0x2e4478, 0xe2725a, 0x0e1e26, 0x263c40],
    [20.4, 0x10163e, 0x3a3060, 0x061016, 0x101e24],
    [24, 0x040816, 0x0c1430, 0x03080e, 0x08161c]
  ];
  const cTop = new THREE.Color(), cHor = new THREE.Color(), cDeep = new THREE.Color(), cShal = new THREE.Color(), cTmp = new THREE.Color();
  function sampleKey(t, idx, out) {
    let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    out.setHex(a[idx]); out.lerp(cTmp.setHex(b[idx]), f);
  }
  const sunDir = new V3(), lightDir = new V3();
  const sunCol = new THREE.Color(), warmCol = new THREE.Color(1.0, 0.55, 0.28), whiteCol = new THREE.Color(1.0, 0.97, 0.9), moonCol = new THREE.Color(0.5, 0.62, 1.0);
  const winDay = new THREE.Color(0.2, 0.3, 0.42), winNight = new THREE.Color(1.0, 0.8, 0.45);
  let nightF = 0, dayF = 1;
  const matWorld = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const matLit = new THREE.MeshBasicMaterial({ vertexColors: true });   // the fire in the hearth: lit day and night
  [matWorld, matGlow, matLit].forEach((m) => { m.onBeforeCompile = voxHook; LIN.add(m); });   // visual v2: gamma-2 vertex colours, the fog

  function updateSky(cam) {
    const t = window.MinestOiaEditor && window.MinestOiaEditor.active && window.MinestOiaEditor.daylight ? V2.editT : ((S.time % 24) + 24) % 24;
    const a = (t - 5.5) / 14 * Math.PI;
    sunDir.set(Math.cos(a), Math.sin(a), 0.3).normalize();
    const e = sunDir.y;
    dayF = smooth(-0.08, 0.35, e);
    nightF = 1 - smooth(-0.12, 0.14, e);
    sampleKey(t, 1, cTop); sampleKey(t, 2, cHor); sampleKey(t, 3, cDeep); sampleKey(t, 4, cShal);
    cTop.convertSRGBToLinear(); cHor.convertSRGBToLinear(); cDeep.convertSRGBToLinear(); cShal.convertSRGBToLinear();
    // sun / moon light (visual v2: colour temperature and strength by the sun's height, linear light; a sky-tinted fill, ground bounce from the land)
    sunKey(e, sunCol);
    if (e > -0.02) { lightDir.copy(sunDir); sun.color.copy(sunCol); sun.intensity = sunI; }
    else { lightDir.copy(sunDir).negate(); sun.color.copy(moonColL); sun.intensity = 0.45 * smooth(0.0, 0.25, -e); }
    hemi.color.copy(cTop).lerp(cHor, 0.45);
    hemi.groundColor.copy(bounceL).multiplyScalar(0.12 + 0.88 * dayF);
    hemi.intensity = lerp(0.9, V2.hemi, dayF) + indoor * (0.35 + 0.8 * nightF);
    if (indoor > 0.05) { const k = indoor * (0.25 + 0.45 * nightF); hemi.color.lerp(candleL, k); hemi.groundColor.lerp(candleGL, k); }   // candlelight fills the rooms, also at night
    fogSun.copy(sunCol).multiplyScalar(V2.glow * (1 - smooth(0.1, 0.65, e)) * smooth(-0.1, 0.02, e));
    const edit = !!(window.MinestOiaEditor && window.MinestOiaEditor.active);
    const under = cam.y < VW.WATER_Y - 0.05 && inLake(cam.x, cam.z);
    if (under) { scene.fog.color.setRGB(0.07, 0.28, 0.4).multiplyScalar(0.3 + dayF * 0.7).convertSRGBToLinear(); scene.fog.density = 0.07; fogSun.setRGB(0, 0, 0); }
    else { scene.fog.color.copy(cHor); scene.fog.density = indoor > 0.5 ? 0.0004 : edit ? V2.fog * 0.75 : V2.fog; }
    renderer.setClearColor(scene.fog.color);
    FOGU.uSunW.value.copy(sunDir); FOGU.uFogSun.value.copy(fogSun);
    // sky uniforms
    const su = skyMat.uniforms;
    su.uTop.value.copy(cTop); su.uHor.value.copy(cHor); su.uSunDir.value.copy(sunDir); su.uSunCol.value.copy(sunCol); su.uFog.value.copy(scene.fog.color);
    su.uTime.value = S.elapsed; su.uDay.value = dayF; su.uNight.value = nightF; su.uSunVis.value = smooth(-0.05, 0.02, e);
    waterMesh.visible = !under; if (farWater) farWater.visible = !under;
    const wu = waterMat.uniforms;
    wu.uSunDir.value.copy(lightDir); wu.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity / 3);
    wu.uTop.value.copy(cTop); wu.uHor.value.copy(cHor); wu.uDeep.value.copy(cDeep); wu.uShallow.value.copy(cShal);
    wu.uFog.value.copy(scene.fog.color); wu.uFogD.value = scene.fog.density; wu.uNight.value = nightF;
    // celestial sprites & stars follow the camera
    sunSprite.position.copy(cam).addScaledVector(sunDir, 900); sunSprite.lookAt(cam);
    moonSprite.position.copy(cam).addScaledVector(sunDir, -900); moonSprite.lookAt(cam);
    sunSprite.visible = false; moonSprite.visible = e < 0.1;   // visual v2: the sun is drawn by the sky shader
    skyMesh.position.copy(cam); stars.position.copy(cam);
    starMat.opacity = clamp(nightF * 1.1 - 0.1, 0, 0.95);
    cloudMesh.visible = !(window.MinestOiaEditor && window.MinestOiaEditor.active);   /* 71 clouds */
    cloudMesh.visible = false;   // visual v2: soft clouds in the sky shader instead of the blocks
    // clouds
    const TILE = cloudMesh.userData.TILE, drift = S.elapsed * 2.2;
    cloudMesh.position.x = Math.floor((cam.x - drift) / TILE) * TILE + drift;
    cloudMesh.position.z = Math.floor(cam.z / TILE) * TILE;
    cloudMat.color.setRGB(1, 1, 1).lerp(cHor, 0.3 * (1 - dayF) + 0.1).multiplyScalar(0.2 + dayF * 0.8);
    // windows glow at night
    matGlow.color.copy(winDay).lerp(winNight, nightF).convertSRGBToLinear().multiplyScalar(1 + nightF * 1.4);
    // lamp lights
  }

  /* ================= world build ================= */
  const chunks = [];
  const worldGroup = new THREE.Group(); scene.add(worldGroup);
  let CX = 0, CZ = 0;
  const dirty = new Set();

  function meshChunk(cx, cz) {
    const i = cx + cz * CX, rec = chunks[i] || (chunks[i] = {});
    const g = DAMesher.buildChunk(world, cx, cz, CH);
    if (rec.opaque) { worldGroup.remove(rec.opaque); rec.opaque.geometry.dispose(); rec.opaque = null; }
    if (rec.glow) { worldGroup.remove(rec.glow); rec.glow.geometry.dispose(); rec.glow = null; }
    if (rec.lit) { worldGroup.remove(rec.lit); rec.lit.geometry.dispose(); rec.lit = null; }
    if (g.opaque) { const m = new THREE.Mesh(g.opaque, matWorld); m.castShadow = m.receiveShadow = true; rec.opaque = m; worldGroup.add(m); }
    if (g.glow) { const m = new THREE.Mesh(g.glow, matGlow); m.castShadow = true; rec.glow = m; worldGroup.add(m); }
    if (g.lit) { const m = new THREE.Mesh(g.lit, matLit); rec.lit = m; worldGroup.add(m); }
  }
  function markDirty(x, z) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
    dirty.add(cx + cz * CX);
    const lx = x - cx * CH, lz = z - cz * CH;
    if (lx === 0 && cx > 0) dirty.add(cx - 1 + cz * CX);
    if (lx === CH - 1 && cx < CX - 1) dirty.add(cx + 1 + cz * CX);
    if (lz === 0 && cz > 0) dirty.add(cx + (cz - 1) * CX);
    if (lz === CH - 1 && cz < CZ - 1) dirty.add(cx + (cz + 1) * CX);
  }

  const solidAt = (x, y, z) => {
    if (y < 0) return true;
    if (x < 0 || x >= world.W || z < 0 || z >= world.D || y >= world.H) return false;
    return world.blocks[x + world.W * (z + world.D * y)] !== 0;
  };
  function groundY(x, z, fromY) {
    for (let y = Math.min(world.H - 1, fromY); y >= 0; y--) if (solidAt(Math.floor(x), y, Math.floor(z))) return y + 1;
    return 1;
  }

  /* ================= shared mesh helpers ================= */
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const matCache = new Map();
  const lam = (hex) => { let m = matCache.get(hex); if (!m) { m = new THREE.MeshLambertMaterial({ color: hex }); matCache.set(hex, m); } return m; };
  function bx(parent, w, h, d, color, x, y, z, shadow) {
    const m = new THREE.Mesh(unitBox, typeof color === 'number' ? lam(color) : color);
    m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = shadow !== false; m.receiveShadow = false;
    parent.add(m); return m;
  }
  const boats = [], gondolas = [];   // (no boats in the mountains)
  function updateBoats() {}

  /* ================= people (instanced voxel villagers) ================= */
  const NPC_N = isTouch ? 14 : 26;
  const npcs = [];
  const PART = {
    body: { w: 0.52, h: 0.72, d: 0.3 }, head: { w: 0.36, h: 0.36, d: 0.36 }, hair: { w: 0.4, h: 0.14, d: 0.4 },
    leg: { w: 0.22, h: 0.62, d: 0.24 }, arm: { w: 0.15, h: 0.62, d: 0.2 }
  };
  let npcMeshes = null;
  const dummy = new THREE.Object3D();
  const SHIRTS = [0xb3221e, 0x2f5fb8, 0xf1e4c0, 0x2f6a3e, 0xe3a72f, 0x5a3a2a, 0x1f1f26, 0xd96aa0, 0xf5f5f0, 0x7a2a2a, 0x3a5a7a];
  const PANTS = [0x20222c, 0x3a3a46, 0x5a4636, 0x2a3a5c, 0x7a7466];
  const SKINS = [0xf0c8a0, 0xe0b48c, 0xc99a74, 0x8d5a3a, 0xf5d6b8];
  const HAIRS = [0x222018, 0x4a3320, 0x8a5a2a, 0xd8c070, 0x888888, 0x111111];

  function makeNPCMeshes() {
    const mk = (p, name) => { const m = new THREE.InstancedMesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xffffff }), NPC_N); m.castShadow = true; m.frustumCulled = false; m.userData.name = name; scene.add(m); return m; };
    npcMeshes = { body: mk(PART.body), head: mk(PART.head), hair: mk(PART.hair), legL: mk(PART.leg), legR: mk(PART.leg), armL: mk(PART.arm), armR: mk(PART.arm) };
    const c = new THREE.Color();
    npcs.forEach((n, i) => {
      npcMeshes.body.setColorAt(i, c.setHex(n.shirt)); npcMeshes.armL.setColorAt(i, c); npcMeshes.armR.setColorAt(i, c);
      npcMeshes.head.setColorAt(i, c.setHex(n.skin)); npcMeshes.hair.setColorAt(i, c.setHex(n.hair));
      npcMeshes.legL.setColorAt(i, c.setHex(n.pants)); npcMeshes.legR.setColorAt(i, c);
    });
    Object.values(npcMeshes).forEach((m) => { m.instanceColor.needsUpdate = true; });
  }

  function surfaceAt(x, z, refY) {
    for (const c of [refY, refY + 1, refY - 1]) {
      if (c < 3) continue;
      if (solidAt(x, c - 1, z) && !solidAt(x, c, z) && !solidAt(x, c + 1, z)) return c;
    }
    return -1;
  }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function spawnNPCs() {
    let tries = 0;
    while (npcs.length < NPC_N && tries++ < 20000) {
      const x = Math.floor(rr(4, world.W - 4)), z = Math.floor(rr(4, world.D - 4));
      if (!world.walk[x + world.W * z]) continue;
      const y = surfaceAt(x, z, world.hm[x + world.W * z]);
      if (y < 0) continue;
      npcs.push({
        x, z, y, tx: x, tz: z, ty: y, p: 1, dx: 1, dz: 0, speed: rr(1.0, 1.7), phase: Math.random() * 6.28, wait: Math.random() * 3,
        shirt: pickOf(SHIRTS), pants: pickOf(PANTS), skin: pickOf(SKINS), hair: pickOf(HAIRS),
        px: x + 0.5, pz: z + 0.5, py: y, yaw: Math.random() * 6.28, h: rr(0.9, 1.08)
      });
    }
  }
  function npcPickNext(n) {
    const opts = [];
    for (const d of DIRS) {
      const nx = n.x + d[0], nz = n.z + d[1];
      if (!world.walk[nx + world.W * nz]) continue;
      const y = surfaceAt(nx, nz, n.y);
      if (y < 0) continue;
      let w = 1;
      if (d[0] === n.dx && d[1] === n.dz) w = 5; else if (d[0] === -n.dx && d[1] === -n.dz) w = 0.15;
      opts.push([nx, nz, y, w, d]);
    }
    if (!opts.length) { n.wait = 1; return; }
    let tot = 0; opts.forEach((o) => (tot += o[3]));
    let r = Math.random() * tot, o = opts[0];
    for (const c of opts) { r -= c[3]; if (r <= 0) { o = c; break; } }
    n.tx = o[0]; n.tz = o[1]; n.ty = o[2]; n.dx = o[4][0]; n.dz = o[4][1]; n.p = 0;
    if (Math.random() < 0.04) n.wait = rr(1, 4);
  }
  function setPart(mesh, i, w, h, d, x, y, z, rx, ry) {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, 0, 'YXZ'); dummy.scale.set(w, h, d); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  function updateNPCs(dt, time) {
    if (!npcMeshes) return;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      let walking = false;
      if (n.wait > 0) n.wait -= dt;
      else {
        if (n.p >= 1) { n.x = n.tx; n.z = n.tz; n.y = n.ty; npcPickNext(n); }
        if (n.p < 1) { n.p = Math.min(1, n.p + dt * n.speed); walking = true; }
      }
      const px = lerp(n.x, n.tx, n.p) + 0.5, pz = lerp(n.z, n.tz, n.p) + 0.5, py = lerp(n.y, n.ty, n.p);
      if (walking) n.yaw += wrapAngle(Math.atan2(n.dx, n.dz) - n.yaw) * (1 - Math.exp(-8 * dt));
      const sw = walking ? Math.sin(time * n.speed * 7 + n.phase) * 0.7 : 0;
      const yaw = n.yaw, s = Math.sin(yaw), c = Math.cos(yaw), k = n.h;
      const loc = (lx, ly, lz) => [px + lx * c + lz * s, py + ly * k, pz - lx * s + lz * c];
      let q;
      q = loc(0, 0.62 + 0.36, 0); setPart(npcMeshes.body, i, 0.52, 0.72 * k, 0.3, q[0], q[1], q[2], 0, yaw);
      q = loc(0, 1.34 + 0.18, 0); setPart(npcMeshes.head, i, 0.36, 0.36 * k, 0.36, q[0], q[1], q[2], 0, yaw);
      q = loc(0, 1.34 + 0.34, 0); setPart(npcMeshes.hair, i, 0.4, 0.14 * k, 0.4, q[0], q[1], q[2], 0, yaw);
      const limb = (mesh, lx, ly, len, ang, w, d) => {
        const cy = -len / 2 * Math.cos(ang), cz = -len / 2 * Math.sin(ang);
        const qq = loc(lx, ly + cy, cz);
        setPart(mesh, i, w, len * k, d, qq[0], qq[1], qq[2], ang, yaw);
      };
      limb(npcMeshes.legL, -0.13, 0.62, 0.62, sw, 0.22, 0.24); limb(npcMeshes.legR, 0.13, 0.62, 0.62, -sw, 0.22, 0.24);
      limb(npcMeshes.armL, -0.34, 1.32, 0.62, -sw * 0.9, 0.15, 0.2); limb(npcMeshes.armR, 0.34, 1.32, 0.62, sw * 0.9, 0.15, 0.2);
      n.px = px; n.pz = pz; n.py = py;
    }
    Object.values(npcMeshes).forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  /* ================= birds ================= */
  const gulls = [], pigeons = [];
  function makeGull() {
    const g = new THREE.Group(), w = 0xf4f4f2;
    bx(g, 0.26, 0.2, 0.7, w, 0, 0, 0, false); bx(g, 0.18, 0.18, 0.2, w, 0, 0.06, 0.42, false); bx(g, 0.07, 0.05, 0.16, 0xe8a020, 0, 0.04, 0.56, false);
    bx(g, 0.2, 0.05, 0.3, 0x909498, 0, 0.0, -0.45, false);
    const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(-0.12, 0.05, 0.05); wr.position.set(0.12, 0.05, 0.05);
    bx(wl, 0.9, 0.04, 0.34, 0xe8e8e6, -0.45, 0, 0, false); bx(wl, 0.4, 0.04, 0.3, 0x45484d, -1.05, 0, 0, false);
    bx(wr, 0.9, 0.04, 0.34, 0xe8e8e6, 0.45, 0, 0, false); bx(wr, 0.4, 0.04, 0.3, 0x45484d, 1.05, 0, 0, false);
    g.add(wl, wr); g.userData = { wl, wr };
    return g;
  }
  function makePigeon() {
    const g = new THREE.Group(), c = 0x6a6e78;
    bx(g, 0.2, 0.17, 0.34, c, 0, 0.17, 0, false); bx(g, 0.12, 0.12, 0.12, 0x585c68, 0, 0.3, 0.2, false); bx(g, 0.06, 0.05, 0.06, 0xd8a050, 0, 0.29, 0.28, false);
    bx(g, 0.1, 0.05, 0.16, 0x4a4e58, 0, 0.17, -0.22, false); bx(g, 0.14, 0.06, 0.08, 0x3a9a8a, 0, 0.25, 0.14, false);
    bx(g, 0.04, 0.1, 0.04, 0xc05050, -0.05, 0.05, 0, false); bx(g, 0.04, 0.1, 0.04, 0xc05050, 0.05, 0.05, 0, false);
    const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(-0.1, 0.2, 0); wr.position.set(0.1, 0.2, 0);
    bx(wl, 0.4, 0.03, 0.22, 0x7a7e88, -0.2, 0, 0, false); bx(wr, 0.4, 0.03, 0.22, 0x7a7e88, 0.2, 0, 0, false);
    g.add(wl, wr); g.userData = { wl, wr };
    return g;
  }
  function spawnBirds() {
    for (let i = 0; i < 8; i++) {
      const g = makeGull(); g.traverse((o) => { if (o.material && o.material.color) o.material = lam(o.material.color.getHex() === 0xe8a020 ? 0xf0c020 : 0x1c1c22); }); scene.add(g);
      gulls.push({ g, cx: rr(60, 200), cz: rr(60, 200), R: rr(14, 50), h: rr(60, 90), sp: rr(0.18, 0.4) * (Math.random() < 0.5 ? 1 : -1), ph: rr(0, 6.28), flap: rr(6, 9) });
    }
    for (let i = 0; i < 0; i++) {
      const g = makePigeon(); scene.add(g);
      const x = rr(114, 158), z = rr(96, 110);
      g.position.set(x, world.BASE, z);
      pigeons.push({ g, x, z, y: world.BASE, tx: x, tz: z, state: 'walk', wait: rr(0, 3), t: 0, dur: 1, sx: 0, sz: 0, ex: 0, ez: 0, arc: 6, peck: Math.random() * 6 });
    }
  }
  function updateBirds(dt, time) {
    for (const b of gulls) {
      const a = b.ph + time * b.sp;
      const x = b.cx + Math.cos(a) * b.R, z = b.cz + Math.sin(a) * b.R;
      b.g.position.set(x, b.h + Math.sin(time * 0.7 + b.ph) * 2.2, z);
      b.g.rotation.y = Math.atan2(-Math.sin(a) * Math.sign(b.sp), Math.cos(a) * Math.sign(b.sp));
      b.g.rotation.z = -0.25 * Math.sign(b.sp);
      const f = Math.sin(time * b.flap + b.ph) * 0.45;
      b.g.userData.wl.rotation.z = f; b.g.userData.wr.rotation.z = -f;
    }
    const pp = player.pos;
    for (const b of pigeons) {
      const g = b.g;
      if (b.state === 'fly') {
        b.t += dt / b.dur;
        const t = Math.min(1, b.t);
        g.position.set(lerp(b.sx, b.ex, t), world.BASE + Math.sin(Math.PI * t) * b.arc, lerp(b.sz, b.ez, t));
        g.rotation.y = Math.atan2(b.ex - b.sx, b.ez - b.sz);
        const f = Math.sin(time * 28 + b.peck) * 0.9; g.userData.wl.rotation.z = f; g.userData.wr.rotation.z = -f;
        if (t >= 1) { b.state = 'walk'; b.x = b.ex; b.z = b.ez; b.tx = b.x; b.tz = b.z; b.wait = rr(1, 3); g.userData.wl.rotation.z = g.userData.wr.rotation.z = 0.5; }
        continue;
      }
      const dx = pp.x - b.x, dz = pp.z - b.z;
      if (dx * dx + dz * dz < 20 && Math.random() < 0.08) {
        b.state = 'fly'; b.t = 0; b.dur = rr(2.2, 3.5); b.sx = b.x; b.sz = b.z; b.arc = rr(5, 9);
        const ang = Math.atan2(-dz, -dx) + rr(-0.9, 0.9), d = rr(14, 30);
        b.ex = clamp(b.x + Math.cos(ang) * d, 114, 158); b.ez = clamp(b.z + Math.sin(ang) * d, 96, 110);
        continue;
      }
      if (b.wait > 0) {
        b.wait -= dt;
        g.rotation.x = (Math.sin(time * 9 + b.peck) > 0.6) ? 0.5 : 0;
        if (b.wait <= 0) { g.rotation.x = 0; b.tx = clamp(b.x + rr(-3, 3), 112, 159); b.tz = clamp(b.z + rr(-3, 3), 95, 110); }
      } else {
        const ddx = b.tx - b.x, ddz = b.tz - b.z, d = Math.hypot(ddx, ddz);
        if (d < 0.1) b.wait = rr(0.5, 4);
        else { const s = Math.min(d, 1.4 * dt); b.x += ddx / d * s; b.z += ddz / d * s; g.rotation.y = Math.atan2(ddx, ddz); }
        g.rotation.x = 0;
      }
      g.position.set(b.x, world.BASE + Math.abs(Math.sin(time * 10 + b.peck)) * 0.03, b.z);
      g.userData.wl.rotation.z = g.userData.wr.rotation.z = 0.55;
    }
  }

  /* ================= flags ================= */
  const flagMeshes = [];
  function spawnFlags() {
    const tex = pixelTex(32, (x, s) => {
      x.fillStyle = '#1f3a8a'; x.fillRect(0, 0, s, s);   // the Union Flag
      x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(s, s); x.moveTo(s, 0); x.lineTo(0, s); x.stroke();
      x.strokeStyle = '#c8102e'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(s, s); x.moveTo(s, 0); x.lineTo(0, s); x.stroke();
      x.fillStyle = '#fff'; x.fillRect(s / 2 - 5, 0, 10, s); x.fillRect(0, s / 2 - 5, s, 10); x.fillStyle = '#c8102e'; x.fillRect(s / 2 - 3, 0, 6, s); x.fillRect(0, s / 2 - 3, s, 6);
    });
    for (const f of world.flags) {
      const geo = new THREE.PlaneGeometry(2.8, 2.8, 8, 6); geo.translate(1.4, -1.4, 0);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
      mesh.position.set(f[0] + 0.5, f[1] + 0.6, f[2]); mesh.castShadow = true; scene.add(mesh);
      flagMeshes.push({ mesh, base: Float32Array.from(geo.attributes.position.array), ph: Math.random() * 6 });
    }
  }
  function updateFlags(time) {
    for (const f of flagMeshes) {
      const p = f.mesh.geometry.attributes.position, a = p.array;
      for (let i = 0; i < p.count; i++) {
        const x = f.base[i * 3], y = f.base[i * 3 + 1], k = x / 2.8;
        a[i * 3 + 2] = Math.sin(x * 1.5 - time * 5 + f.ph) * 0.32 * k + Math.sin(y * 2 - time * 3) * 0.05 * k;
        a[i * 3 + 1] = y - Math.sin(x * 1.1 - time * 4 + f.ph) * 0.06 * k;
      }
      p.needsUpdate = true; f.mesh.geometry.computeVertexNormals();
    }
  }

  const glb = { mixer: null };

  /* ================= landmarks / teleports ================= */
  function look(fx, fy, fz, tx, ty, tz) { const dx = tx - fx, dy = ty - fy, dz = tz - fz; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }
  let TELE = [], TOUR = null;
  function buildTele() {   // every landmark of the world: walk to its doorstep / viewpoint, the summit by air
    TELE = world.landmarks.map((l) => {
      if (l.tp) return { name: l.name, en: l.en, id: l.id, mode: l.tp.mode, p: l.tp.p, t: l.tp.t };
      if (l.id === 'summit') return { name: l.name, en: l.en, mode: 'fly', p: [l.x - 14, l.top + 8, l.z + 18], t: [l.x, l.top, l.z] };
      return { name: l.name, en: l.en, mode: 'walk', p: [l.x, l.top + 4, l.z + 3.5], t: [l.x, l.top - 4, l.z - 6] };
    });
    TELE.push({ name: '庄园全景', en: 'Highclere from the park', id: 'pano', mode: 'fly', p: [190, 64, 196], t: [128, 52, 115] });
    TOUR = world.tour;
  }
  let tourCam = null, tourTgt = null;
  function initTour() {
    tourCam = new THREE.CatmullRomCurve3(TOUR.cam.map((p) => new V3(p[0], p[1], p[2])), true, 'centripetal');
    tourTgt = new THREE.CatmullRomCurve3(TOUR.tgt.map((p) => new V3(p[0], p[1], p[2])), true, 'centripetal');
  }

  /* ================= modes ================= */
  const MODE_LABEL = { tour: '导览模式 · 点击或按任意键开始探索', walk: '步行模式', fly: '飞行模式' };
  let rideIdx = 0, ridePrevHeading = 0;
  function setMode(m, keepPos) {
    const prev = S.mode;
    if (!keepPos && (m === 'walk' || m === 'fly') && (prev === 'tour')) {
      player.pos.set(camera.position.x, camera.position.y - 1.62, camera.position.z);
      player.vel.set(0, 0, 0);
    }
    S.mode = m;
    player.fly = m === 'fly';
    if (m !== 'walk') S.sit = null;
    $('modeLabel').textContent = MODE_LABEL[m];
    $('crosshair').style.display = (m === 'walk' || m === 'fly') ? 'block' : 'none';
    updateHotbar(); updateHint();
    if (m === 'tour') exitLock();
  }
  function teleport(t) {
    S.sit = null;
    const f = look(t.p[0], t.p[1] + 1.62, t.p[2], t.t[0], t.t[1], t.t[2]);
    player.yaw = f.yaw; player.pitch = f.pitch;
    let y = t.p[1];
    if (t.mode === 'walk') y = groundY(t.p[0], t.p[2], t.p[1] < 3 ? world.H - 1 : Math.floor(t.p[1] + 1));   // the floor at that height (rooms have floors above them)
    player.pos.set(t.p[0], y + 0.01, t.p[2]); player.vel.set(0, 0, 0);
    setMode(t.mode, true);
    if (!isTouch) requestLock();
  }

  /* ================= input ================= */
  function requestLock() { if (!isTouch && canvas.requestPointerLock && !document.pointerLockElement) { try { canvas.requestPointerLock(); } catch (e) { /* ignore */ } } }
  function exitLock() { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); }
  document.addEventListener('pointerlockchange', () => {
    S.locked = document.pointerLockElement === canvas;
    $('lockHint').style.display = (!S.locked && !isTouch && (S.mode === 'walk' || S.mode === 'fly')) ? 'block' : 'none';
  });
  const inField = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  window.addEventListener('keydown', (e) => {
    if (inField(e)) return;
    keys[e.code] = true;
    if (S.mode === 'tour' && !e.metaKey && !e.ctrlKey && !/^(F\d+|Tab|Escape|Digit\d|KeyT|KeyY|KeyH|KeyE)$/.test(e.code)) { setMode('fly'); requestLock(); }
    if (e.code === 'Space') {
      e.preventDefault();
      const now = performance.now();
      if (now - player.lastSpace < 300 && (S.mode === 'walk' || S.mode === 'fly')) setMode(S.mode === 'fly' ? 'walk' : 'fly');
      player.lastSpace = now;
    }
    if (e.code === 'KeyF' && (S.mode === 'walk' || S.mode === 'fly')) setMode(S.mode === 'fly' ? 'walk' : 'fly');
    if (e.code === 'KeyT') cycleTime();
    if (e.code === 'KeyY') toggleAuto();
    if (e.code === 'KeyH') $('hint').classList.toggle('hide');
    if (e.code === 'KeyE' && (S.mode === 'walk' || S.mode === 'fly')) interact();
    const m = /^Digit([1-9])$/.exec(e.code);
    if (m) hotbarAction(parseInt(m[1], 10) - 1);
    if (e.code === 'Escape') { $('lmMenu').style.display = 'none'; }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  let dragging = false;
  canvas.addEventListener('mousedown', (e) => {
    $('lmMenu').style.display = 'none';
    if (S.mode === 'tour') { setMode('fly'); requestLock(); return; }
    if (!S.locked) { requestLock(); dragging = true; return; }
    if (S.mode !== 'walk' && S.mode !== 'fly') return;
    if (e.button === 0 || e.button === 2) interact(true);   // click a door or a chair (no block building in this world)
  });
  window.addEventListener('mouseup', () => { dragging = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mousemove', (e) => {
    if (!(S.locked || dragging)) return;
    if (S.mode === 'tour') return;
    player.yaw -= (e.movementX || 0) * 0.0022;
    player.pitch = clamp(player.pitch - (e.movementY || 0) * 0.0022, -1.55, 1.55);
  });

  // touch: left joystick, right-side look
  (function touchInit() {
    const joyEl = $('joy'), knob = joyEl.firstElementChild;
    let jid = null, jc = null, lid = null, lx = 0, ly = 0, ltx = 0, lty = 0, lt0 = 0;
    joyEl.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; jid = t.identifier; const r = joyEl.getBoundingClientRect(); jc = [r.left + r.width / 2, r.top + r.height / 2]; if (S.mode === 'tour') setMode('walk'); }, { passive: false });
    window.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === jid) {
          let dx = (t.clientX - jc[0]) / 50, dy = (t.clientY - jc[1]) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
          joy.x = dx; joy.y = dy; knob.style.transform = 'translate(' + dx * 40 + 'px,' + dy * 40 + 'px)';
        } else if (t.identifier === lid) {
          player.yaw -= (t.clientX - lx) * 0.005; player.pitch = clamp(player.pitch - (t.clientY - ly) * 0.005, -1.5, 1.5); lx = t.clientX; ly = t.clientY;
        }
      }
    }, { passive: true });
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } if (t.identifier === lid) { lid = null; if (performance.now() - lt0 < 220 && Math.hypot(t.clientX - ltx, t.clientY - lty) < 8 && (S.mode === 'walk' || S.mode === 'fly')) { interact(true); } } } };
    window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
    canvas.addEventListener('touchstart', (e) => {
      $('lmMenu').style.display = 'none';
      if (S.mode === 'tour') { setMode('walk'); return; }
      const t = e.changedTouches[0]; if (lid === null) { lid = t.identifier; lx = ltx = t.clientX; ly = lty = t.clientY; lt0 = performance.now(); }
    }, { passive: true });
    const hold = (el, key) => { el.addEventListener('touchstart', (e) => { e.preventDefault(); touchBtn[key] = true; }, { passive: false }); el.addEventListener('touchend', () => { touchBtn[key] = false; }); el.addEventListener('touchcancel', () => { touchBtn[key] = false; }); };
    hold($('tJump'), 'jump'); hold($('tDown'), 'down');
    $('tUse').addEventListener('touchstart', (e) => { e.preventDefault(); if (S.mode === 'tour') setMode('walk'); interact(); }, { passive: false });
    $('tFly').addEventListener('touchstart', (e) => { e.preventDefault(); if (S.mode === 'tour') setMode('walk'); else setMode(S.mode === 'fly' ? 'walk' : 'fly'); }, { passive: false });
  })();

  /* ================= player physics ================= */
  const HW = 0.3, PH = 1.8;
  function blocked(px, py, pz) {
    const x0 = Math.floor(px - HW), x1 = Math.floor(px + HW), y0 = Math.floor(py), y1 = Math.floor(py + PH - 0.001), z0 = Math.floor(pz - HW), z1 = Math.floor(pz + HW);
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (solidAt(x, y, z)) return true;
    return false;
  }
  function movePlayer(dt) {
    const p = player, n = consoleInput;
    p.yaw += ((n.lookLeft ? 1 : 0) - (n.lookRight ? 1 : 0) - (n.lookX || 0)) * dt * 1.6;
    p.pitch = Math.max(-1.5, Math.min(1.5, p.pitch + ((n.lookUp ? 1 : 0) - (n.lookDown ? 1 : 0) + (n.lookY || 0)) * dt * 1.2));
    const fwd = (keys.KeyW || keys.ArrowUp || n.forward ? 1 : 0) - (keys.KeyS || keys.ArrowDown || n.back ? 1 : 0) - joy.y + (n.moveY || 0);
    const side = (keys.KeyD || keys.ArrowRight || n.right ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || n.left ? 1 : 0) + joy.x + (n.moveX || 0);
    let ix = side, iz = -fwd;
    const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
    const wx = cos * ix + sin * iz, wz = -sin * ix + cos * iz;
    const sprint = !!(n.fast || keys.ShiftLeft || keys.ShiftRight || keys.ControlLeft && !p.fly);
    const jump = !!(n.up || keys.Space || touchBtn.jump);
    const down = !!(keys.KeyC || (p.fly && (keys.ShiftLeft || keys.ShiftRight)) || touchBtn.down || n.down);
    const feetCellWater = p.pos.y + 1.0 < VW.WATER_Y && !solidAt(Math.floor(p.pos.x), Math.floor(p.pos.y + 0.5), Math.floor(p.pos.z));
    p.swim = !p.fly && feetCellWater;
    if (p.climbT > 0) p.climbT -= dt;
    const climbing = !p.fly && p.climbT > 0;
    let speed;
    if (p.fly) speed = sprint ? 42 : 17; else if (p.swim || climbing) speed = 2.8; else speed = sprint ? 7.4 : 4.5;
    const k = p.fly ? 1 - Math.exp(-9 * dt) : (p.onGround || p.swim || climbing ? 1 - Math.exp(-14 * dt) : 1 - Math.exp(-3 * dt));
    p.vel.x += (wx * speed - p.vel.x) * k; p.vel.z += (wz * speed - p.vel.z) * k;
    if (p.fly) {
      const vy = (jump ? 1 : 0) - (down ? 1 : 0);
      p.vel.y += (vy * (sprint ? 28 : 12) - p.vel.y) * (1 - Math.exp(-9 * dt));
    } else if (p.swim || climbing) {
      let target = clamp((VW.WATER_Y - 1.25 - p.pos.y) * 3, -3, 3);
      if (jump) target = 3.6; if (down) target = -3.6;
      if (climbing) target = 5.6;
      p.vel.y += (target - p.vel.y) * (1 - Math.exp(-8 * dt));
    } else {
      p.vel.y -= 30 * dt; if (p.vel.y < -50) p.vel.y = -50;
      if (jump && p.onGround) { p.vel.y = 8.6; p.onGround = false; }
    }
    // sub-stepped axis-separated collision
    const steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
    let hitH = false;
    for (let s = 0; s < steps; s++) {
      const nx = p.pos.x + p.vel.x * h;
      if (blocked(nx, p.pos.y, p.pos.z)) {
        if (p.onGround && !blocked(nx, p.pos.y + 1.02, p.pos.z)) { p.pos.y += 1.02; p.stepOff -= 1.02; p.pos.x = nx; }
        else { p.vel.x = 0; hitH = true; }
      } else p.pos.x = nx;
      const nz = p.pos.z + p.vel.z * h;
      if (blocked(p.pos.x, p.pos.y, nz)) {
        if (p.onGround && !blocked(p.pos.x, p.pos.y + 1.02, nz)) { p.pos.y += 1.02; p.stepOff -= 1.02; p.pos.z = nz; }
        else { p.vel.z = 0; hitH = true; }
      } else p.pos.z = nz;
      const ny = p.pos.y + p.vel.y * h;
      if (blocked(p.pos.x, ny, p.pos.z)) {
        if (p.vel.y < 0) { const sy = Math.floor(ny) + 1; if (!blocked(p.pos.x, sy, p.pos.z)) p.pos.y = sy; }
        p.vel.y = 0;
      } else p.pos.y = ny;
      p.onGround = !p.fly && p.vel.y <= 0 && blocked(p.pos.x, p.pos.y - 0.03, p.pos.z);
    }
    if (p.swim && hitH && jump) p.climbT = 0.55;
    p.stepOff += (0 - p.stepOff) * (1 - Math.exp(-14 * dt));
    if (p.pos.y < -20) { p.pos.set(world.spawn.x, world.spawn.y + 2, world.spawn.z); p.vel.set(0, 0, 0); }
    p.pos.x = clamp(p.pos.x, -600, 800); p.pos.z = clamp(p.pos.z, -600, 800);
  }

  /* ================= block interaction ================= */
  function buildHeld() {}   // (the Alpine engine's block palette is not used: whole modules only)
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000 }));
  outline.visible = false; scene.add(outline);
  const rayDir = new V3();
  let target = null;
  function raycastVoxel(o, d, maxD) {
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
    const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
    const tdx = d.x ? Math.abs(1 / d.x) : Infinity, tdy = d.y ? Math.abs(1 / d.y) : Infinity, tdz = d.z ? Math.abs(1 / d.z) : Infinity;
    let tx = d.x > 0 ? (x + 1 - o.x) * tdx : d.x < 0 ? (o.x - x) * tdx : Infinity;
    let ty = d.y > 0 ? (y + 1 - o.y) * tdy : d.y < 0 ? (o.y - y) * tdy : Infinity;
    let tz = d.z > 0 ? (z + 1 - o.z) * tdz : d.z < 0 ? (o.z - z) * tdz : Infinity;
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let i = 0; i < 64; i++) {
      if (solidAt(x, y, z) && x >= 0 && x < world.W && z >= 0 && z < world.D && y >= 0 && y < world.H) return { x, y, z, nx, ny, nz };
      if (tx < ty && tx < tz) { t = tx; x += sx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (ty < tz) { t = ty; y += sy; ty += tdy; nx = 0; ny = -sy; nz = 0; }
      else { t = tz; z += sz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
      if (t > maxD) break;
    }
    return null;
  }
  function updateTarget() {
    if (S.mode !== 'walk' && S.mode !== 'fly') { outline.visible = false; target = null; return; }
    camera.getWorldDirection(rayDir);
    target = raycastVoxel(camera.position, rayDir, p_reach());
    const tid = target ? world.blocks[world.idx(target.x, target.y, target.z)] : 0;
    if (target && (tid === B.DOOR || tid === B.CHAIR || tid === B.BENCH)) { outline.visible = true; outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5); } else outline.visible = false;   // only what E can use is outlined
  }
  const p_reach = () => (player.fly ? 12 : 6.5);
  /* ================= doors & seats ================= */
  function doorAt(x, y, z) { return world.doors.find((d) => d.x === x && d.z === z && (d.y === y || d.y + 1 === y)); }
  function toggleDoor(d) {   // double doors (the front door, the garden door): both leaves move together
    const was = d.open; toggleLeaf(d); if (d.open === was) return;
    for (const q of world.doors) if (q !== d && q.y === d.y && q.face === d.face && Math.abs(q.x - d.x) + Math.abs(q.z - d.z) === 1 && q.open !== d.open) toggleLeaf(q, true);
  }
  function toggleLeaf(d, quiet) {
    if (d.open) {
      const pp = player.pos; if (Math.abs(pp.x - (d.x + 0.5)) < 0.8 && Math.abs(pp.z - (d.z + 0.5)) < 0.8 && pp.y < d.y + 2) { toast('先从门口让开～'); return; }
      world.set(d.x, d.y, d.z, B.DOOR, d.c); world.set(d.x, d.y + 1, d.z, B.DOOR, d.c); d.open = false; if (!quiet) toast('🚪 关门');
    } else {
      d.c = world.cols[world.idx(d.x, d.y, d.z)];
      world.set(d.x, d.y, d.z, 0, 0); world.set(d.x, d.y + 1, d.z, 0, 0); d.open = true; if (!quiet) toast('🚪 开门');
    }
    markDirty(d.x, d.z);
    if (window.__daDoor) window.__daDoor(d);
  }
  function nearDoor(r) { const p = player.pos; let best = null, bd = r; for (const d of world.doors) { const k = Math.hypot(p.x - (d.x + 0.5), p.z - (d.z + 0.5)); if (k < bd && Math.abs(p.y - d.y) < 2.2) { bd = k; best = d; } } return best; }
  function nearSeat(r) { const p = player.pos; let best = null, bd = r; for (const s2 of world.seats) { const k = Math.hypot(p.x - s2.x, p.z - s2.z); if (k < bd && Math.abs(p.y - s2.y) < 1.6) { bd = k; best = s2; } } return best; }
  function sitOn(s2) { S.sit = s2; player.pos.set(s2.x, s2.y, s2.z); player.vel.set(0, 0, 0); if (s2.yaw != null) player.yaw = s2.yaw; player.pitch = 0.04; toast('🪑 坐下 · 移动即可站起来'); }
  function standUp() { const s2 = S.sit; S.sit = null; if (!s2) return; player.pos.set(s2.x, s2.y + 0.02, s2.z); player.vel.set(0, 0, 0); }
  function interact(onlyTarget) {   // E / right-click / tap: the door or seat you look at, else the nearest one
    if (S.sit) { standUp(); return true; }
    if (target) {
      const id = world.blocks[world.idx(target.x, target.y, target.z)];
      if (id === B.DOOR) { const d = doorAt(target.x, target.y, target.z); if (d) { toggleDoor(d); return true; } }
      if (id === B.CHAIR || id === B.BENCH) { const s2 = world.seats.find((q) => Math.floor(q.x) === target.x && Math.floor(q.z) === target.z && q.y === target.y + 1); if (s2) { sitOn(s2); return true; } }
    }
    if (onlyTarget) return false;
    const d = nearDoor(2.4); if (d) { toggleDoor(d); return true; }
    const s3 = nearSeat(1.8); if (s3) { sitOn(s3); return true; }
    toast('附近没有门或座位'); return false;
  }
  function useHint() {   // what E would do here
    const el = $('useHint'); if (!el) return;
    let t = '';
    if (S.mode === 'walk') {
      if (S.sit) t = '移动：站起来';
      else { const tg = target && world.blocks[world.idx(target.x, target.y, target.z)]; const d = nearDoor(2.4), s3 = nearSeat(1.8);
        if (tg === B.DOOR || d) { const dd = (tg === B.DOOR ? doorAt(target.x, target.y, target.z) : d) || d; t = dd && dd.open ? 'E · 关门' : 'E · 开门'; }
        else if (tg === B.CHAIR || tg === B.BENCH || s3) t = 'E · 坐下'; }
    }
    if (el.textContent !== t) el.textContent = t;
    el.style.display = t ? 'block' : 'none';
  }

  /* ================= chimney smoke ================= */
  let smoke = null;
  function spawnSmoke() {
    const per = 10, n = world.chimneys.length * per, pos = new Float32Array(n * 3), seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) seeds[i] = Math.random() * 6;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xdedede, size: 0.9, transparent: true, opacity: 0.55, depthWrite: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    smoke = { pos, seeds, per, geo };
  }
  function updateSmoke(time) {
    if (!smoke) return; const { pos, seeds, per } = smoke;
    for (let i = 0; i < seeds.length; i++) {
      const c = world.chimneys[(i / per) | 0], a = (time * 0.5 + seeds[i]) % 6;
      pos[i * 3] = c[0] + Math.sin(a * 1.3 + seeds[i] * 4) * 0.22 * a + a * 0.4; pos[i * 3 + 1] = c[1] + a * 1.05; pos[i * 3 + 2] = c[2] + Math.cos(a * 1.1 + seeds[i] * 3) * 0.22 * a;
    }
    smoke.geo.attributes.position.needsUpdate = true;
  }

  /* ================= cows in the pasture ================= */
  const cows = [];
  function makeCow() {   // a sheep of the park: white fleece, black face and legs
    const g = new THREE.Group(), w = 0xf0ece0, b = 0x26221e;
    bx(g, 0.75, 0.6, 1.05, w, 0, 0.75, 0); bx(g, 0.8, 0.2, 0.9, w, 0, 1.02, 0);
    bx(g, 0.34, 0.36, 0.4, b, 0, 0.95, 0.66); bx(g, 0.38, 0.12, 0.3, w, 0, 1.15, 0.6);
    bx(g, 0.08, 0.06, 0.14, b, 0.2, 1.02, 0.6); bx(g, 0.08, 0.06, 0.14, b, -0.2, 1.02, 0.6);
    bx(g, 0.12, 0.12, 0.12, b, 0, 0.8, 0.58); bx(g, 0.1, 0.1, 0.1, w, 0, 0.6, -0.55);
    for (const [x, z] of [[-0.22, -0.35], [0.22, -0.35], [-0.22, 0.35], [0.22, 0.35]]) bx(g, 0.12, 0.45, 0.12, b, x, 0.23, z);
    return g;
  }
  function spawnCows() {
    const P = world.pasture; if (!P.length) return;
    for (let i = 0; i < 18; i++) { const c = P[Math.floor(Math.random() * P.length)], g = makeCow(); scene.add(g); cows.push({ g, x: c[0] + 0.5, z: c[1] + 0.5, tx: c[0] + 0.5, tz: c[1] + 0.5, wait: rr(0, 4) }); }
  }
  function updateCows(dt, time) {
    const P = world.pasture;
    for (const c of cows) {
      if (c.wait > 0) { c.wait -= dt; c.g.children[2].position.y = Math.sin(time * 2 + c.x) > 0.3 ? 0.75 : 0.95; }
      else { const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); if (d < 0.1) { c.wait = rr(2, 7); const n = P[Math.floor(Math.random() * P.length)]; if (Math.hypot(n[0] - c.x, n[1] - c.z) < 8) { c.tx = n[0] + 0.5; c.tz = n[1] + 0.5; } } else { const st = Math.min(d, 0.7 * dt); c.x += dx / d * st; c.z += dz / d * st; c.g.rotation.y = Math.atan2(dx, dz); } }
      const y = world.hm[Math.floor(c.x) + world.W * Math.floor(c.z)];
      c.g.position.set(c.x, y, c.z);
    }
  }

  /* ================= HUD ================= */
  let toastT = 0;
  function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }

  const SLOTS = [
    { ic: '🎥', tip: '导览', act: () => setMode('tour') },
    { ic: '🚶', tip: '步行', act: () => { setMode('walk'); requestLock(); } },
    { ic: '🕊️', tip: '飞行', act: () => { setMode('fly'); requestLock(); } },
    { ic: '🚪', tip: '开门 / 坐下 (E)', act: () => { if (S.mode === 'tour') setMode('walk'); interact(); } },
    { ic: '📍', tip: '地标传送', act: () => toggleLmMenu() },
    { ic: '🌅', tip: '切换时间 (T)', act: () => cycleTime() },
    { ic: '⏱️', tip: '昼夜循环 (Y)', act: () => toggleAuto() },
    { ic: '◐', tip: '阴影', act: () => toggleShadows() },
    { ic: '🏰', tip: '庄园全景', act: () => teleport(TELE.find((t) => t.id === 'pano') || TELE[TELE.length - 1]) }
  ];
  function buildHotbar() {
    const hb = $('hotbar'); hb.innerHTML = '';
    SLOTS.forEach((s, i) => {
      const el = document.createElement('div'); el.className = 'slot'; el.id = 'slot' + i;
      el.innerHTML = '<small>' + (i + 1) + '</small>' + s.ic + '<em>' + s.tip + '</em>';
      el.addEventListener('mousedown', (e) => e.stopPropagation());
      el.addEventListener('click', () => hotbarAction(i));
      hb.appendChild(el);
    });
    updateHotbar();
  }
  function hotbarAction(i) { if (SLOTS[i]) SLOTS[i].act(); }
  function updateHotbar() {
    const modeIdx = { tour: 0, walk: 1, fly: 2 }[S.mode];
    SLOTS.forEach((s, i) => {
      const el = $('slot' + i); if (!el) return;
      el.classList.toggle('on', i === modeIdx || (i === 6 && S.auto) || (i === 7 && S.shadows));
      el.classList.toggle('off', (i === 6 && !S.auto) || (i === 7 && !S.shadows));
    });
  }
  function updateHint() {
    const h = {
      tour: '点击画面 / 任意键：进入探索<br>1-9：功能栏 · T：时间 · 📍 地标',
      walk: 'WASD 移动 · 空格 跳 · Shift 冲刺<br>E / 点击门或椅子：开门 · 坐下<br>📍 地标：中央大厅 · 主楼梯 · 图书馆 · 餐厅 · 起居室 · 书房<br>F / 双击空格：飞行',
      fly: 'WASD 飞行 · 空格 上升 · C/Shift 下降<br>Ctrl 加速 · F 落地'
    };
    $('hint').innerHTML = h[S.mode] + '<br><span style="opacity:.7">H 隐藏提示</span>';
    $('lockHint').style.display = (!S.locked && !isTouch && S.mode !== 'tour') ? 'block' : 'none';
  }
  function toggleLmMenu() {
    const m = $('lmMenu');
    if (m.style.display === 'flex') { m.style.display = 'none'; return; }
    m.innerHTML = '';
    TELE.forEach((t) => { const b = document.createElement('button'); b.innerHTML = t.name + '<small>' + t.en + '</small>'; b.onclick = () => { m.style.display = 'none'; teleport(t); }; m.appendChild(b); });
    m.style.display = 'flex';
  }
  function cycleTime() {
    const presets = [6.6, 12.5, 17.8, 21.6];
    let i = presets.findIndex((p) => p > S.time + 0.05); if (i < 0) i = 0;
    S.time = presets[i]; $('timeSlider').value = S.time;
    toast(['清晨', '正午', '黄昏', '夜晚'][i]);
  }
  function toggleAuto() { S.auto = !S.auto; updateHotbar(); toast(S.auto ? '昼夜循环：开' : '昼夜循环：关'); }
  function toggleShadows() {
    if (!renderer.shadowMap.enabled && !S.shadows) { renderer.shadowMap.enabled = true; }
    S.shadows = !S.shadows; sun.castShadow = S.shadows; matWorld.needsUpdate = true;
    updateHotbar(); toast(S.shadows ? '阴影：开' : '阴影：关');
  }
  $('timeSlider').addEventListener('input', (e) => { S.time = parseFloat(e.target.value); });
  ['mousedown', 'touchstart'].forEach((ev) => { $('timeSlider').addEventListener(ev, (e) => e.stopPropagation()); $('mmWrap').addEventListener(ev, (e) => e.stopPropagation()); });

  /* ---- minimap ---- */
  let mmBase = null;
  function buildMinimap() {
    const { W, D } = world;
    const c = document.createElement('canvas'); c.width = W; c.height = D;
    const x = c.getContext('2d'), img = x.createImageData(W, D);
    for (let z = 0; z < D; z++) for (let i = 0; i < W; i++) {
      const k = i + W * z, h = world.topH[k], b = world.topB[k], pc = world.palette[world.topC[k]] || [1, 1, 1];
      let r, g, bl;
      if (h < VW.WATER_Y && b === B.GRAVEL) { r = 40; g = 140; bl = 150; }
      else {
        const sh = 0.62 + Math.min(h, 45) / 45 * 0.5 - (world.topH[Math.min(W - 1, i + 1) + W * Math.min(D - 1, z + 1)] > h ? 0.12 : 0);
        r = pc[0] * 255 * sh; g = pc[1] * 255 * sh; bl = pc[2] * 255 * sh;
        if (b === B.ROOF) { r = 190 * sh; g = 90 * sh; bl = 60 * sh; }
        if (b === B.PATH) { r = 196; g = 190; bl = 178; }
        if (b === B.SNOW || b === B.ROCKSNOW) { r = 245 * sh; g = 248 * sh; bl = 255 * sh; }
      }
      const o = k * 4; img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = bl; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); mmBase = c;
  }
  const mm = $('mm'), mmx = mm.getContext('2d');
  function drawMinimap() {
    if (!mmBase) return;
    mmx.imageSmoothingEnabled = false;
    mmx.drawImage(mmBase, 0, 0);
    mmx.fillStyle = '#fff';
    world.landmarks.forEach((l) => mmx.fillRect(Math.floor(l.x) - 1, Math.floor(l.z) - 1, 3, 3));
    const cp = camera.position;
    mmx.save(); mmx.translate(cp.x, cp.z); mmx.rotate(-player.yaw + Math.PI);
    mmx.fillStyle = '#ff3b3b'; mmx.strokeStyle = '#000'; mmx.lineWidth = 1;
    mmx.beginPath(); mmx.moveTo(0, -6); mmx.lineTo(4, 5); mmx.lineTo(0, 2.5); mmx.lineTo(-4, 5); mmx.closePath(); mmx.fill(); mmx.stroke();
    mmx.restore();
  }
  mm.addEventListener('click', (e) => {
    const r = mm.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * world.W, z = (e.clientY - r.top) / r.height * world.D;
    const gy = Math.max(world.topH[Math.floor(x) + world.W * Math.floor(z)] || 5, 5);
    player.pos.set(x, gy + 12, z); player.vel.set(0, 0, 0);
    if (S.mode === 'tour') player.pitch = -0.25;
    setMode('fly', true);
    toast('已飞到 (' + Math.round(x) + ', ' + Math.round(z) + ')');
  });

  /* ---- landmark banner ---- */
  let lastLm = null, bannerTimer = 0;
  function updateBanner() {
    const cp = camera.position;
    let best = null, bd = 1e9;
    for (const l of world.landmarks) { const d = Math.hypot(cp.x - l.x, cp.z - l.z); if (d >= l.r || cp.y >= l.top + 8 || cp.y <= l.top - 16) continue; const k = d + (l.top >= cp.y - 1 && l.top <= cp.y + 8 ? 0 : 8); if (k < bd) { bd = k; best = l; } }   // the floor you are on wins over the room above or below
    if (best !== lastLm) {
      lastLm = best;
      if (best) { $('bannerT').textContent = best.name; $('bannerS').textContent = best.en; $('banner').classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => $('banner').classList.remove('show'), 3800); }
    }
  }

  /* ================= camera per mode ================= */
  const _la = new V3(), _tc = new V3(), _tt = new V3();
  function updateCamera(dt) {
    if (window.MinestOiaEditor && window.MinestOiaEditor.frame()) return;   /* My World 71: the editing camera */
    if (S.mode === 'tour') {
      S.tourT = (S.tourT + dt / TOUR.dur) % 1;
      tourCam.getPointAt(S.tourT, _tc); tourTgt.getPointAt(S.tourT, _tt);
      camera.position.copy(_tc); camera.lookAt(_tt);
      const d = new V3().subVectors(_tt, _tc);
      player.yaw = Math.atan2(-d.x, -d.z); player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      player.pos.set(_tt.x, _tt.y, _tt.z);
      camera.fov = 66;
    } else {
      if (S.sit) {   // seated: any move stands you up
        const mv = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || keys.Space || Math.hypot(joy.x, joy.y) > 0.3 || touchBtn.jump;
        if (mv) standUp(); else { player.vel.set(0, 0, 0); camera.position.set(S.sit.x, S.sit.y + 0.3, S.sit.z); camera.rotation.set(player.pitch, player.yaw, 0); camera.updateProjectionMatrix(); return; }
      }
      movePlayer(dt);
      camera.position.set(player.pos.x, player.pos.y + 1.62 + player.stepOff, player.pos.z);
      camera.rotation.set(player.pitch, player.yaw, 0);
      const spr = (keys.ShiftLeft || keys.ShiftRight || keys.ControlLeft) && (Math.abs(player.vel.x) + Math.abs(player.vel.z) > 3);
      camera.fov += ((spr ? 80 : 72) - camera.fov) * (1 - Math.exp(-8 * dt));
    }
    camera.updateProjectionMatrix();
  }

  /* shadow camera follows the player/target, snapped to the shadow texel grid */
  const _r = new V3(), _u = new V3(), _c = new V3(), _up = new V3(0, 1, 0);
  function updateShadow() {   // visual v2: in the editing view the shadow box covers the whole map; walking, it reaches ahead of the camera
    if (!S.shadows) return;
    const ed = !!(window.MinestOiaEditor && window.MinestOiaEditor.active), half = ed ? Math.ceil(Math.max(world.W, world.D) * 0.75) : SH, sc = sun.shadow.camera;
    if (sc.right !== half) { Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, far: ed ? 1000 : 420 }); sc.updateProjectionMatrix(); sun.shadow.normalBias = ed ? 0.1 : 0.03; }
    const ctr = _c;
    if (ed) ctr.set(world.W / 2, world.BASE + 6, world.D / 2);
    else if (S.mode === 'tour') ctr.copy(player.pos);
    else { camera.getWorldDirection(_fw); _fw.y = 0; if (_fw.lengthSq() > 1e-6) _fw.normalize(); ctr.copy(camera.position).addScaledVector(_fw, SH * 0.45); }
    _r.crossVectors(_up, lightDir).normalize(); _u.crossVectors(lightDir, _r).normalize();
    const tex = (half * 2) / sun.shadow.mapSize.x;
    const a = Math.round(ctr.dot(_r) / tex) * tex, b = Math.round(ctr.dot(_u) / tex) * tex, d = ctr.dot(lightDir);
    ctr.set(0, 0, 0).addScaledVector(_r, a).addScaledVector(_u, b).addScaledVector(lightDir, d);
    sun.target.position.copy(ctr);
    sun.position.copy(ctr).addScaledVector(lightDir, ed ? 480 : 200);
    sun.target.updateMatrixWorld();
  }
  const _fw = new V3();
  function updateLamps() {   // the 6 nearest lights: chandeliers / candles inside burn day and night, lanterns outside at night
    const cp = camera.position, arr = world.lamps, best = [];
    for (let i = 0; i < arr.length; i++) {
      const l = arr[i]; if (!l[3] && nightF < 0.05) continue;
      const d = (l[0] - cp.x) ** 2 + (l[1] - cp.y) ** 2 * 2.5 + (l[2] - cp.z) ** 2;
      if (best.length < lampLights.length || d < best[best.length - 1][0]) { best.push([d, l]); best.sort((p, q) => p[0] - q[0]); if (best.length > lampLights.length) best.pop(); }
    }
    lampLights.forEach((L, i) => { const b = best[i]; if (!b) { L.intensity = 0; return; } const l = b[1]; L.position.set(l[0], l[1] + 0.4, l[2]); L.intensity = (l[3] ? 1.35 : 1.7 * nightF) * (l[4] || 1) * 1.7; L.distance = l[3] ? 18 : 16; });
    // indoors: is there a roof above the camera?
    const x = Math.floor(cp.x), z = Math.floor(cp.z); let roof = 0; if (x >= 0 && z >= 0 && x < world.W && z < world.D) for (let y = Math.floor(cp.y) + 1; y < Math.min(world.H, cp.y + 30); y++) if (solidAt(x, y, z)) { roof = 1; break; }
    indoor += (roof - indoor) * 0.5;
  }
  /* ================= main loop ================= */
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 60;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || window.__voxelPaused) { last = now; return; }   /* 71 perf: no work while the page is hidden or the overlay is closed */
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    S.elapsed += dt;
    if (S.auto) S.time = (S.time + dt * 0.12) % 24;
    updateCamera(dt);
    updateSky(camera.position);
    waterMat.uniforms.uTime.value = S.elapsed;
    farFloor.position.x = waterMesh.position.x; farFloor.position.z = waterMesh.position.z;
    updateNPCs(dt, S.elapsed); updateBirds(dt, S.elapsed); updateFlags(S.elapsed); updateSmoke(S.elapsed); updateCows(dt, S.elapsed);
    if (props) props.update(dt, S.elapsed, camera.position, nightF);
    updateTarget();
    updateShadow();
    S.lampT -= dt; if (S.lampT <= 0) { S.lampT = 0.25; updateLamps(); }
    S.linT = (S.linT || 0) - dt; if (S.linT <= 0) { S.linT = 1; linearize(scene); }   // visual v2: things made later (birds, the held block)
    // rebuild edited chunks (max 2 per frame)
    if (dirty.size) { let n = 0; for (const i of dirty) { meshChunk(i % CX, Math.floor(i / CX)); dirty.delete(i); if (++n >= 2) break; } }
    $('uw').style.display = camera.position.y < VW.WATER_Y - 0.05 && inLake(camera.position.x, camera.position.z) ? 'block' : 'none';
    S.hudT -= dt;
    if (S.hudT <= 0) {
      S.hudT = 0.2;
      const cp = camera.position, hh = Math.floor(S.time), mmn = Math.floor((S.time - hh) * 60);
      $('clock').textContent = String(hh).padStart(2, '0') + ':' + String(mmn).padStart(2, '0');
      if (S.auto) $('timeSlider').value = S.time;
      $('coords').textContent = 'XYZ ' + cp.x.toFixed(0) + ' ' + cp.y.toFixed(0) + ' ' + cp.z.toFixed(0) + ' · ' + fps.toFixed(0) + ' fps';
      drawMinimap(); updateBanner(); useHint();
    }
    fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    renderer.render(scene, camera);
  }

  /* ================= boot ================= */
  const setLoad = (msg, p) => { $('loadMsg').textContent = msg; $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; };
  async function boot() {
    try {
      setLoad('铺开汉普郡的草坡与田野…', 0.04); await nextFrame();
      world = window.__daWorld || VW.create(1842); window.__daWorld = world;
      if (window.__daApply) window.__daApply(world, null);
      window.__da = window.__voxel = { controls: consoleControls, world, player, scene, camera, S, setMode, teleport, markDirty, interact, toggleDoor, sitOn, renderer, stats: () => { const r = renderer.info; return { drawCalls: r.render.calls, tris: r.render.triangles, geometries: r.memory.geometries, textures: r.memory.textures, fps: Math.round(fps), props: props ? props.stats() : null }; }, lights: () => lampLights.map((l) => +l.intensity.toFixed(2)), indoor: () => indoor };
      { waterMesh.geometry.dispose(); waterMesh.geometry = new THREE.PlaneGeometry(world.W, world.D); waterMesh.position.x = world.W / 2; waterMesh.position.z = world.D / 2; lakeHW = world.W / 2; lakeHD = world.D / 2; }   // visual v2: one sheet over the whole map (the lakes showed only round the camera)
      player.pos.set(world.spawn.x, world.spawn.y, world.spawn.z);
      setLoad('烘焙像素贴图…', 0.16); await nextFrame();
      const atlas = new THREE.CanvasTexture(DATex.buildCanvas());
      atlas.magFilter = THREE.NearestFilter; atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false; atlas.encoding = THREE.sRGBEncoding;
      matWorld.map = atlas; matGlow.map = atlas; matLit.map = atlas; matWorld.needsUpdate = true; matGlow.needsUpdate = true; matLit.needsUpdate = true;
      CX = Math.ceil(world.W / CH); CZ = Math.ceil(world.D / CH);
      const total = CX * CZ; let done = 0;
      for (let cz = 0; cz < CZ; cz++) for (let cx = 0; cx < CX; cx++) {
        meshChunk(cx, cz); done++;
        if (done % 3 === 0) { setLoad('砌巴斯石 · 立塔楼与尖顶 ' + done + '/' + total, 0.2 + 0.6 * done / total); await nextFrame(); }
      }
      setLoad('点亮壁炉与吊灯 · 挂上油画…', 0.86); await nextFrame();
      props = DAProps.build(world, THREE, scene, { isTouch, low: LOWQ });
      spawnNPCs(); makeNPCMeshes(); spawnBirds(); spawnFlags(); spawnSmoke(); spawnCows();
      buildFarWater(); linearize(scene);   // visual v2
      buildHeld(); buildMinimap(); buildTele(); initTour(); buildHotbar();
      setLoad('完成', 1);
      applyURLCamera();
      setMode(S.mode); updateHint();
      $('loading').classList.add('done');
      requestAnimationFrame(frame);
    } catch (err) {
      console.error(err);
      setLoad('加载失败：' + (err && err.message ? err.message : err), 1);
    }
  }
  function applyURLCamera() {
    const c = qs.get('cam');
    if (c) {
      const v = c.split(',').map(Number);
      if (v.length >= 6) {
        const f = look(v[0], v[1], v[2], v[3], v[4], v[5]);
        player.pos.set(v[0], v[1] - 1.62, v[2]); player.yaw = f.yaw; player.pitch = f.pitch; S.mode = 'fly';
      }
    }
    const m = qs.get('mode'); if (m && ['tour', 'walk', 'fly'].includes(m)) S.mode = m;
    if (m === 'walk' && !c) { player.pos.set(world.spawn.x, world.spawn.y, world.spawn.z); player.yaw = world.spawn.yaw; }
    if (qs.get('hud') === '0') $('hud').style.display = 'none';
  }
  boot();
})();
