/* Alpine Chalet Voxel — main application (the Venezia Voxel engine, ported by tools/port_app.py):
   renderer, sky/day-night, a mountain lake, player, doors and seats, villagers on the lanes, cows, chimney smoke, UI. */
(function () {
  'use strict';
  const VW = window.AlpineWorld, B = VW.B;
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
  const EMBED = !!window.__alpEmbed;   // inside My World (tools/voxel-alps/patch_alps.py)
  const isTouch = ('ontouchstart' in window) || matchMedia('(pointer:coarse)').matches;
  if (isTouch) document.body.classList.add('touch');

  /* ================= renderer / scene ================= */
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
  const wantShadow = qs.get('q') !== 'low' && !(isTouch && qs.get('shadow') !== '1');
  renderer.shadowMap.enabled = wantShadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  /* ================= visual v2 (2026-12-03): sRGB + ACES, art-directed light, sky, water, lamp glow, desktop bloom =================
     The same block is in the Santorini, Alpine, Venice and Hallstatt engines; only V2W (the world's art direction) differs.
     Phones and ?q=low: ACES straight to the screen, no post pass, 3-octave sky. Desktop: HDR target + bloom + grade. */
  const V2W = { expo: 1.0, sun: 1.0, hemi: 1.15, cloud: 0.5, bounce: 0x6f8a4a, fogBlue: 0.35, mist: [0.0016, 16, 0.09], wave: 0.55, bloom: 0.5, thr: 2.4, sat: 1.14, far: true,
    ridge: { r: 270, base: 16, h: 95, snowY: 74, seed: 3.1, rock: 0x7d8088, snow: 0xf2f5fa, forest: 0x2c4a30 } };
  const V2 = { low: qs.get('q') === 'low', post: !isTouch && qs.get('q') !== 'low' && qs.get('post') !== '0' };
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = V2.post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;   // the post pass does ACES itself
  renderer.toneMappingExposure = V2W.expo;
  // shared uniforms for the aerial-perspective fog every lit material gets (sun-side haze, low valley / lake mist)
  const V2U = { uV2Sun: { value: new THREE.Vector3(0, 1, 0) }, uV2SunFog: { value: new THREE.Color() }, uV2Mist: { value: new THREE.Vector3(V2W.mist[0], V2W.mist[1], V2W.mist[2]) } };
  const V2FOG_PARS = 'varying vec3 vV2Dir; uniform vec3 uV2Sun; uniform vec3 uV2SunFog; uniform vec3 uV2Mist;\n' +
    'vec3 v2Fog(vec3 col, vec3 rel, vec3 fogC, float dens){ float d = length(rel); vec3 n = rel / max(d, 1e-3);\n' +
    ' float f = 1.0 - exp(-dens * dens * d * d);\n' +
    ' float wy = cameraPosition.y + rel.y; float m = uV2Mist.x * exp(-max(wy - uV2Mist.y, 0.0) * uV2Mist.z) * min(d, 420.0);\n' +
    ' f = clamp(max(f, 1.0 - exp(-m)), 0.0, 1.0);\n' +
    ' float s = pow(max(dot(n, uV2Sun), 0.0), 6.0);\n' +
    ' return mix(col, mix(fogC, uV2SunFog, s), f); }\n';
  function v2Patch(shader) {
    Object.assign(shader.uniforms, V2U);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vV2Dir;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n vColor.xyz = pow(max(vColor.xyz, vec3(0.0)), vec3(2.2));\n#endif')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vV2Dir = vec3(dot(viewMatrix[0].xyz, mvPosition.xyz), dot(viewMatrix[1].xyz, mvPosition.xyz), dot(viewMatrix[2].xyz, mvPosition.xyz));');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + V2FOG_PARS)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n#ifdef FOG_EXP2\n gl_FragColor.rgb = v2Fog(gl_FragColor.rgb, vV2Dir, fogColor, fogDensity);\n#else\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, length(vV2Dir)));\n#endif\n#endif');
  }
  // every hand-picked hex colour is sRGB: convert once, give textures sRGB decoding and the patched fog (materials made later too)
  const v2Seen = new WeakSet();
  function v2Mat(m) {
    if (!m || v2Seen.has(m)) return; v2Seen.add(m);
    if (m.isShaderMaterial || m.isRawShaderMaterial || m.isMeshStandardMaterial) return;   // glTF materials are linear already
    if (!m.userData.v2lin) { if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); }
    if (m.map && m.map.encoding !== THREE.sRGBEncoding) { m.map.encoding = THREE.sRGBEncoding; m.map.needsUpdate = true; }
    if (m.isMeshLambertMaterial || m.isMeshBasicMaterial) m.onBeforeCompile = v2Patch;
    m.needsUpdate = true;
  }
  function v2Linearize() { scene.traverse((o) => { const m = o.material; if (Array.isArray(m)) m.forEach(v2Mat); else v2Mat(m); }); }
  const V2GL_NOISE = 'float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }\n' +
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1.0,0.0)), f.x), mix(h21(i+vec2(0.0,1.0)), h21(i+vec2(1.0,1.0)), f.x), f.y); }\n';
  // inverse ACES (three's fit + matrices): palette colours are what the screen should show; the scene needs the radiance that maps to them
  const V2IM = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777).invert();
  const V2OM = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
  const v2V = new THREE.Vector3();
  const v2Fit = (y) => { y = Math.min(Math.max(y, 0), 0.95); const a = 1 - y * 0.983729, b = 0.0245786 - y * 0.4329510, c = -(0.000090537 + y * 0.238081); return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); };
  function v2Inv(col) {
    v2V.set(col.r, col.g, col.b).applyMatrix3(V2OM);
    v2V.set(v2Fit(v2V.x), v2Fit(v2V.y), v2Fit(v2V.z)).applyMatrix3(V2IM).multiplyScalar(0.6 / V2W.expo);
    return col.setRGB(Math.max(v2V.x, 0), Math.max(v2V.y, 0), Math.max(v2V.z, 0));
  }
  const v2DTop = new THREE.Color(), v2DHor = new THREE.Color(), v2D = new THREE.Color();
  const V2INV = { uOMi: { value: V2OM }, uIMi: { value: V2IM }, uIE: { value: 0.6 / V2W.expo } };
  const V2INV_GL = 'uniform mat3 uOMi; uniform mat3 uIMi; uniform float uIE;\n' +
    'float v2fi(float y){ y = clamp(y, 0.0, 0.95); float a = 1.0 - y * 0.983729, b = 0.0245786 - y * 0.4329510, c = -(0.000090537 + y * 0.238081); return (-b + sqrt(b * b - 4.0 * a * c)) / (2.0 * a); }\n' +
    'vec3 v2inv(vec3 y){ vec3 v = uOMi * y; v = vec3(v2fi(v.x), v2fi(v.y), v2fi(v.z)); return max(uIMi * v * uIE, 0.0); }\n';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbcdcf4, 0.0028);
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
  let world = null;
  const S = { mode: 'tour', sit: null, time: parseFloat(qs.get('t')) || 10.5, auto: qs.get('auto') === '1', shadows: wantShadow, tourT: 0, hudT: 0, lampT: 0, held: 0, locked: false, elapsed: 0 };
  const keys = Object.create(null);
  let consoleInput = {};   /* My World 71: the console's Walk in (as in Santorini) */
  const player = { pos: new V3(90.5, 22, 103.5), vel: new V3(), yaw: 0, pitch: 0.02, onGround: false, swim: false, fly: false, stepOff: 0, lastSpace: 0, climbT: 0 };
  const joy = { x: 0, y: 0 };
  const touchBtn = { jump: false, down: false };
  const consoleControls = {
    input: function (next) { consoleInput = Object.assign({}, next); },
    stop: function () { consoleInput = {}; for (const k in keys) keys[k] = false; joy.x = joy.y = 0; touchBtn.jump = touchBtn.down = false; player.vel.set(0, 0, 0); }
  };

  /* ================= lights ================= */
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x6a5a48, 0.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.castShadow = wantShadow;
  sun.shadow.mapSize.set(2048, 2048);
  const SH = 72;
  Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 420 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.045;
  scene.add(sun, sun.target);
  const lampLights = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb464, 0, 16, 1.6); lampLights.push(l); scene.add(l); }

  /* ================= sky ================= */
  const skyMat = new THREE.ShaderMaterial({   /* visual v2: gradient sky, sun disc + halo, horizon haze that is the fog colour, painted clouds */
    side: THREE.BackSide, depthWrite: false, fog: false,
    defines: { OCT: (isTouch || V2.low) ? 3 : 5 },
    uniforms: Object.assign({
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
      uTime: { value: 0 }, uCloud: { value: V2W.cloud }, uCloudCol: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() }, uDisc: { value: 1 }, uFB: { value: V2W.fogBlue }
    }, V2INV),
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uCloudCol; uniform vec3 uCloudShade;\n' +
      'uniform float uTime; uniform float uCloud; uniform float uDisc; uniform float uFB; varying vec3 vDir;\n' + V2GL_NOISE + V2INV_GL +
      'float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++){ s += a*vn(p); p = p*2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }\n' +
      'void main(){ vec3 d = normalize(vDir); float h = d.y; float hp = max(h, 0.0);\n' +
      ' float sd = max(dot(d, uSunDir), 0.0);\n' +
      ' vec3 hor = mix(uHor, uTop, uFB * (1.0 - sd * sd));\n' +
      ' vec3 col = v2inv(mix(hor, uTop, pow(hp, 0.42)));\n' +
      ' float vis = smoothstep(-0.22, 0.04, uSunDir.y); float low = 1.0 - smoothstep(0.0, 0.55, uSunDir.y);\n' +
      ' col += uSunCol * (pow(sd, 3.0) * (0.06 + 0.32*low) * (1.0 - 0.6*smoothstep(0.0, 0.5, h)) + pow(sd, 28.0) * 0.45 + pow(sd, 380.0) * 2.5) * vis;\n' +
      ' col += uSunCol * smoothstep(0.99955, 0.99975, sd) * 26.0 * vis * uDisc;\n' +
      ' if (h > 0.0 && uCloud > 0.0) {\n' +
      '  vec2 uv = d.xz / (h + 0.1) * 1.4 + vec2(uTime * 0.005, uTime * 0.0018);\n' +
      '  float n = fbm(uv);\n' +
      '  float c = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.3, n);\n' +
      '  float n2 = fbm(uv + uSunDir.xz * 0.18);\n' +
      '  float lit = clamp(0.62 + (n - n2) * 3.5, 0.0, 1.0);\n' +
      '  vec3 cc = v2inv(mix(uCloudShade, uCloudCol, lit)) + uSunCol * pow(sd, 5.0) * 0.9 * (1.0 - c * 0.6) * vis;\n' +
      '  col = mix(col, cc, c * smoothstep(0.0, 0.16, h) * 0.94); }\n' +
      ' col = mix(col, v2inv(hor), smoothstep(0.05, -0.02, h));\n' +
      ' gl_FragColor = vec4(col, 1.0);\n' +
      '#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 24), skyMat);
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
  cloudMesh.position.y = 125;
  scene.add(cloudMesh);

  // distant sea floor beyond the generated map
  const farFloor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x51683f }));
  farFloor.rotation.x = -Math.PI / 2; farFloor.position.y = 18;
  scene.add(farFloor);

  /* ================= water ================= */
  const waterMat = new THREE.ShaderMaterial({   /* visual v2: wave normals, Schlick fresnel, sky reflection, sun glint, depth tint + shoreline foam */
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    defines: { V2HI: (isTouch || V2.low) ? 0 : 1 },
    uniforms: Object.assign({
      uTime: { value: 0 }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
      uSky: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
      uFog: { value: new THREE.Color() }, uFogD: { value: 0.0028 }, uNight: { value: 0 },
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uFoam: { value: new THREE.Color(1, 1, 1) },
      uDepth: { value: null }, uMap: { value: new THREE.Vector4(0, 0, 1, 1) }, uHasDepth: { value: 0 }, uWave: { value: V2W.wave }, uFB: { value: V2W.fogBlue }
    }, V2U, V2INV),
    vertexShader: 'varying vec3 vW; varying float vD; varying vec3 vV2Dir; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vV2Dir = w.xyz - cameraPosition; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFog; uniform float uFogD; uniform float uNight;\n' +
      'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGlow; uniform vec3 uFoam; uniform sampler2D uDepth; uniform vec4 uMap; uniform float uHasDepth; uniform float uWave;\n' +
      'varying vec3 vW; varying float vD; uniform float uFB;\n' + V2FOG_PARS + V2GL_NOISE + V2INV_GL +
      'vec2 wv(vec2 p, vec2 dir, float k, float sp, float a){ float ph = dot(dir, p) * k + uTime * sp; return dir * (cos(ph) * a * k); }\n' +
      'void main(){\n' +
      ' vec3 V = normalize(cameraPosition - vW); vec2 p = vW.xz;\n' +
      ' float far = smoothstep(25.0, 240.0, vD);\n' +
      ' vec2 g = wv(p, vec2(0.80, 0.60), 0.55, 1.10, 0.10) + wv(p, vec2(-0.45, 0.89), 0.85, 1.45, 0.06) + wv(p, vec2(0.96, -0.28), 1.6, 2.1, 0.03);\n' +
      '#if V2HI == 1\n' +
      ' g += wv(p, vec2(-0.2, -0.98), 2.9, 2.9, 0.014) + wv(p, vec2(0.6, -0.8), 4.7, 3.7, 0.008);\n' +
      ' float e = 0.35; vec2 q = p * 1.7 + vec2(uTime * 0.35, uTime * 0.21);\n' +
      ' g += vec2(vn(q + vec2(e, 0.0)) - vn(q - vec2(e, 0.0)), vn(q + vec2(0.0, e)) - vn(q - vec2(0.0, e))) * 0.22;\n' +
      '#endif\n' +
      ' g *= uWave * mix(1.0, 0.22, far);\n' +
      ' vec3 N = normalize(vec3(-g.x, 1.0, -g.y));\n' +
      ' float cosT = max(dot(N, V), 0.0);\n' +
      ' float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);\n' +
      ' vec3 R = reflect(-V, N); R.y = abs(R.y);\n' +
      ' float sr = max(dot(R, uSunDir), 0.0);\n' +
      ' vec3 sky = v2inv(mix(mix(uHor, uTop, uFB * (1.0 - sr * sr)), uTop, pow(max(R.y, 0.0), 0.42)));\n' +
      ' sky += uGlow * (pow(sr, 3.0) * 0.25 + pow(sr, 28.0) * 0.6);\n' +
      ' float depth = 9.0; vec2 uv = (p - uMap.xy) / uMap.zw;\n' +
      ' if (uHasDepth > 0.5 && uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) depth = texture2D(uDepth, uv).r * 16.0;\n' +
      ' float k = 1.0 - exp(-depth * 0.55);\n' +
      ' vec3 body = mix(uShallow, uDeep, k);\n' +
      ' vec3 col = mix(body, sky, F);\n' +
      ' float glint = pow(sr, 900.0) * 60.0 + pow(sr, 120.0) * 2.0;\n' +
      ' col += uSunCol * glint * (1.0 - far * 0.5);\n' +
      ' float fn = vn(p * 1.3 + vec2(uTime * 0.25, -uTime * 0.18)) * 0.6 + vn(p * 3.4 - uTime * 0.4) * 0.4;\n' +
      ' float band = 0.5 + 0.5 * sin(depth * 9.0 - uTime * 1.8);\n' +
      ' float foam = (1.0 - smoothstep(0.08, 0.85, depth)) * smoothstep(0.42, 0.72, fn * 0.75 + band * 0.35) * (1.0 - far) * uHasDepth;\n' +
      ' col = mix(col, uFoam, foam * 0.85);\n' +
      ' float a = clamp(mix(0.66, 0.97, max(k, F)) + foam, 0.0, 1.0);\n' +
      ' col = v2Fog(col, vW - cameraPosition, uFog, uFogD);\n' +
      ' float fo = 1.0 - exp(-uFogD * uFogD * vD * vD); a = mix(a, 1.0, fo);\n' +
      ' gl_FragColor = vec4(col, a);\n' +
      '#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(56, 40), waterMat);   // the Bergsee (centred on the lake by the world at boot)
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.y = VW.WATER_Y; waterMesh.renderOrder = 5; waterMesh.frustumCulled = false;
  const inLake = (x, z) => Math.abs(x - waterMesh.position.x) < 28 && Math.abs(z - waterMesh.position.z) < 20;
  scene.add(waterMesh);

  /* ================= time of day ================= */
  const KEYS = [
    [0, 0x050818, 0x0e1535, 0x04101c, 0x0a2438],
    [5, 0x0a1232, 0x28285a, 0x061424, 0x123046],
    [6.3, 0x3a5a9a, 0xf09a70, 0x0e3a4a, 0x2a6a74],
    [8, 0x5aa2e4, 0xcde6f6, 0x0f5866, 0x4ab8b4],
    [12, 0x3a8ce8, 0xbcdcf4, 0x0c6070, 0x52c4bc],
    [16.5, 0x4a96e0, 0xcfe2f2, 0x0e5a6a, 0x48b6b0],
    [18, 0x4a7cc8, 0xf8b878, 0x124858, 0x3a8a86],
    [19.2, 0x2a3270, 0xe2745c, 0x0a2a3e, 0x2a5668],
    [20.6, 0x0e1438, 0x35305a, 0x061a2a, 0x123446],
    [24, 0x050818, 0x0e1535, 0x04101c, 0x0a2438]
  ];
  const cTop = new THREE.Color(), cHor = new THREE.Color(), cDeep = new THREE.Color(), cShal = new THREE.Color(), cTmp = new THREE.Color();
  function sampleKey(t, idx, out) {
    let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    out.setHex(a[idx]); out.lerp(cTmp.setHex(b[idx]), f); out.convertSRGBToLinear();   // visual v2: keys are sRGB
  }
  const sunDir = new V3(), lightDir = new V3();
  const sunCol = new THREE.Color(), warmCol = new THREE.Color(1.0, 0.55, 0.28), whiteCol = new THREE.Color(1.0, 0.97, 0.9), moonCol = new THREE.Color(0.5, 0.62, 1.0);
  const winDay = new THREE.Color(0.2, 0.3, 0.42), winNight = new THREE.Color(2.6, 1.55, 0.62);   // visual v2: linear, HDR at night (blooms)
  let nightF = 0, dayF = 1;
  const matWorld = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const matLit = new THREE.MeshBasicMaterial({ vertexColors: true });   // the fire in the hearth: lit day and night

  /* visual v2: art-directed light keys (sRGB hex, converted): [hour, sun/moon colour, intensity, hemi sky, hemi ground, hemi intensity, sun-side haze] */
  const LKEYS = [
    [0, 0x8ea6e6, 0.42, 0x26325e, 0x0c0e16, 0.55, 0x1c2444],
    [4.6, 0x8ea6e6, 0.3, 0x2a3262, 0x100f18, 0.5, 0x3a3052],
    [5.5, 0xff8a50, 0.06, 0x524e86, 0x221a22, 0.48, 0xc06a50],
    [6.4, 0xffa262, 1.5, 0x8c98c8, 0x5c4636, 0.52, 0xffb080],
    [8, 0xffd8ac, 2.5, 0xa8c6ee, 0x78664e, 0.6, 0xffe2bc],
    [12, 0xfff6ea, 2.9, 0xaecbf4, 0x86745a, 0.64, 0xfff0d8],
    [16, 0xffe6c2, 2.85, 0xaac4ea, 0x88694c, 0.6, 0xffdcac],
    [17.4, 0xffb468, 2.75, 0x9cb0de, 0x8c5e40, 0.56, 0xffaa66],
    [18.6, 0xff8048, 2.0, 0x8c86bc, 0x6c4438, 0.5, 0xff8a52],
    [19.5, 0xd86452, 0.06, 0x544e8e, 0x2a2032, 0.46, 0xa85464],
    [20.4, 0x8ea6e6, 0.3, 0x2a3664, 0x0e0e18, 0.52, 0x2a2a52],
    [24, 0x8ea6e6, 0.42, 0x26325e, 0x0c0e16, 0.55, 0x1c2444]
  ];
  const v2C = new THREE.Color(), v2Bounce = new THREE.Color(V2W.bounce).convertSRGBToLinear(), v2SunFog = new THREE.Color();
  function lkSeg(t) { let i = 0; while (i < LKEYS.length - 2 && t >= LKEYS[i + 1][0]) i++; const a = LKEYS[i], b = LKEYS[i + 1]; return [a, b, smooth(0, 1, (t - a[0]) / (b[0] - a[0]))]; }
  function lkCol(sg, k, out) { return out.setHex(sg[0][k]).lerp(v2C.setHex(sg[1][k]), sg[2]).convertSRGBToLinear(); }
  function lkNum(sg, k) { return lerp(sg[0][k], sg[1][k], sg[2]); }
  function v2Light(t, e) {
    const sg = lkSeg(t);
    lkCol(sg, 1, sun.color); sun.intensity = lkNum(sg, 2) * V2W.sun;
    lightDir.copy(sunDir); if (e <= -0.02) lightDir.negate();   // the moon is opposite the sun
    sunCol.copy(sun.color);
    lkCol(sg, 3, hemi.color); lkCol(sg, 4, hemi.groundColor).lerp(v2Bounce, 0.45 * dayF);
    hemi.intensity = lkNum(sg, 5) * V2W.hemi;
    lkCol(sg, 6, v2SunFog);
  }
  function updateSky(cam) {
    const t = ((S.time % 24) + 24) % 24;
    const a = (t - 5.5) / 14 * Math.PI;
    sunDir.set(Math.cos(a), Math.sin(a), 0.3).normalize();
    const e = sunDir.y;
    dayF = smooth(-0.08, 0.35, e);
    nightF = 1 - smooth(-0.12, 0.14, e);
    sampleKey(t, 1, cTop); sampleKey(t, 2, cHor); sampleKey(t, 3, cDeep); sampleKey(t, 4, cShal);
    v2DTop.copy(cTop); v2DHor.copy(cHor); v2Inv(cTop); v2Inv(cHor.lerp(v2DTop, V2W.fogBlue)); v2Inv(cDeep); v2Inv(cShal);   // visual v2: palette = what the screen shows
    // sun / moon light, hemisphere sky and ground bounce (visual v2)
    v2Light(t, e);
    // sky uniforms
    skyMat.uniforms.uTop.value.copy(cTop); skyMat.uniforms.uHor.value.copy(cHor);
    skyMat.uniforms.uSunDir.value.copy(sunDir); skyMat.uniforms.uTop.value.copy(v2DTop); skyMat.uniforms.uHor.value.copy(v2DHor); skyMat.uniforms.uSunCol.value.copy(v2SunFog); skyMat.uniforms.uTime.value = S.elapsed;
    { const su = skyMat.uniforms, warm = 0.55 * (1 - smooth(0.08, 0.5, e)) * dayF;   // cloud colours as shown, then to radiance
      su.uCloudCol.value.setRGB(1, 1, 1).lerp(v2D.copy(sun.color).multiplyScalar(1 / Math.max(sun.color.r, sun.color.g, 1e-3)), warm).multiplyScalar(lerp(0.1, 0.93, dayF));
      su.uCloudShade.value.copy(v2DTop).multiplyScalar(0.62).add(v2D.copy(v2DHor).multiplyScalar(0.3)).lerp(v2D.setRGB(0.5, 0.42, 0.5), 0.25 * warm); }
    V2U.uV2Sun.value.copy(sunDir); v2Inv(V2U.uV2SunFog.value.copy(v2DHor).lerp(v2D.copy(v2SunFog).multiplyScalar(0.85), 0.5 * smooth(-0.1, 0.12, e)));
    const under = cam.y < VW.WATER_Y - 0.05 && inLake(cam.x, cam.z);
    if (under) { scene.fog.color.setRGB(0.07, 0.28, 0.4).multiplyScalar(0.3 + dayF * 0.7); scene.fog.density = 0.07; }
    else { scene.fog.color.copy(cHor); scene.fog.density = 0.0028; }
    renderer.setClearColor(scene.fog.color);
    V2U.uV2Mist.value.x = under ? 0 : V2W.mist[0];
    waterMesh.visible = !under;   // (an alpine lake: turquoise, see KEYS)
    const wu = waterMat.uniforms;
    wu.uSunDir.value.copy(lightDir); wu.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.45);
    wu.uTop.value.copy(v2DTop); wu.uHor.value.copy(v2DHor); wu.uGlow.value.copy(v2SunFog).multiplyScalar(smooth(-0.15, 0.05, e));
    wu.uFoam.value.copy(hemi.color).multiplyScalar(hemi.intensity * 0.9).add(v2C.copy(sun.color).multiplyScalar(sun.intensity * 0.3 * Math.max(0, e)));
    wu.uSky.value.copy(cHor).lerp(cTop, 0.35); wu.uDeep.value.copy(cDeep); wu.uShallow.value.copy(cShal);
    wu.uFog.value.copy(cHor); wu.uFogD.value = scene.fog.density; wu.uNight.value = nightF;
    // celestial sprites & stars follow the camera
    sunSprite.position.copy(cam).addScaledVector(sunDir, 900); sunSprite.lookAt(cam);
    moonSprite.position.copy(cam).addScaledVector(sunDir, -900); moonSprite.lookAt(cam);
    sunSprite.visible = e > -0.12; moonSprite.visible = e < 0.1;
    skyMesh.position.copy(cam); stars.position.copy(cam);
    starMat.opacity = clamp(nightF * 1.1 - 0.1, 0, 0.95);
    // clouds
    const TILE = cloudMesh.userData.TILE, drift = S.elapsed * 2.2;
    cloudMesh.position.x = Math.floor((cam.x - drift) / TILE) * TILE + drift;
    cloudMesh.position.z = Math.floor(cam.z / TILE) * TILE;
    cloudMat.color.setRGB(1, 1, 1).lerp(cHor, 0.3 * (1 - dayF) + 0.1).multiplyScalar(0.2 + dayF * 0.8);
    // windows glow at night
    matGlow.color.copy(cTop).multiplyScalar(0.4).lerp(winNight, nightF);
    // lamp lights
    const ni = nightF;
    lampLights.forEach((l) => { l.intensity = 3.2 * ni; });
    v2GlowU.uNight.value = ni; v2GlowU.uScale.value = renderer.domElement.height * 0.2;
  }

  /* ================= world build ================= */
  const chunks = [];
  const worldGroup = new THREE.Group(); scene.add(worldGroup);
  let CX = 0, CZ = 0;
  const dirty = new Set();

  function meshChunk(cx, cz) {
    const i = cx + cz * CX, rec = chunks[i] || (chunks[i] = {});
    const g = AlpineMesher.buildChunk(world, cx, cz, CH);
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
      gulls.push({ g, cx: rr(50, 140), cz: rr(30, 110), R: rr(14, 40), h: rr(46, 74), sp: rr(0.18, 0.4) * (Math.random() < 0.5 ? 1 : -1), ph: rr(0, 6.28), flap: rr(6, 9) });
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
      x.fillStyle = '#d52b1e'; x.fillRect(0, 0, s, s);
      x.fillStyle = '#ffffff'; x.fillRect(13, 6, 6, 20); x.fillRect(6, 13, 20, 6);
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
      if (l.id === 'summit') return { name: l.name, en: l.en, mode: 'fly', p: [l.x - 14, l.top + 8, l.z + 18], t: [l.x, l.top, l.z] };
      return { name: l.name, en: l.en, mode: 'walk', p: [l.x, l.top + 4, l.z + 3.5], t: [l.x, l.top - 4, l.z - 6] };
    });
    TELE.push({ name: '山谷全景', en: 'Valley view', mode: 'fly', p: [92, 52, 150], t: [92, 24, 96] });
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
    $('held').style.display = (m === 'walk' || m === 'fly') ? 'flex' : 'none';
    updateHotbar(); updateHint();
    if (m === 'tour') exitLock();
  }
  function teleport(t) {
    S.sit = null;
    const f = look(t.p[0], t.p[1] + 1.62, t.p[2], t.t[0], t.t[1], t.t[2]);
    player.yaw = f.yaw; player.pitch = f.pitch;
    let y = t.p[1];
    if (t.mode === 'walk') y = groundY(t.p[0], t.p[2], t.p[1] < 3 ? world.H - 1 : Math.floor(t.p[1] + 6));   // no height given: the ground there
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
    if (e.code === 'KeyQ') cycleHeld(-1);
    if (e.code === 'KeyR') cycleHeld(1);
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
    if (e.button === 0) breakBlock(); else if (e.button === 2) { if (!interact(true)) placeBlock(); } else if (e.button === 1) pickBlock();
  });
  window.addEventListener('mouseup', () => { dragging = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mousemove', (e) => {
    if (!(S.locked || dragging)) return;
    if (S.mode === 'tour') return;
    player.yaw -= (e.movementX || 0) * 0.0022;
    player.pitch = clamp(player.pitch - (e.movementY || 0) * 0.0022, -1.55, 1.55);
  });
  window.addEventListener('wheel', (e) => { if (S.locked && (S.mode === 'walk' || S.mode === 'fly')) cycleHeld(e.deltaY > 0 ? 1 : -1); }, { passive: true });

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
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } if (t.identifier === lid) { lid = null; if (performance.now() - lt0 < 220 && Math.hypot(t.clientX - ltx, t.clientY - lty) < 8 && (S.mode === 'walk' || S.mode === 'fly')) { if (!interact(true)) breakBlock(); } } } };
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
  const HELD = [];
  function buildHeld() {
    const P = world.pal;
    HELD.push(
      { n: '原木墙', id: B.LOGW, c: P(0.42, 0.27, 0.15) }, { n: '木板', id: B.PLANKS, c: P(0.62, 0.42, 0.24) },
      { n: '石墙', id: B.STONE, c: P(0.78, 0.76, 0.72) }, { n: '白灰墙', id: B.PLASTER, c: P(0.96, 0.94, 0.88) },
      { n: '木瓦屋顶', id: B.ROOF, c: P(0.36, 0.25, 0.18) }, { n: '窗（夜亮灯）', id: B.GLASS, c: 0 },
      { n: '红百叶窗', id: B.SHUTTER, c: P(0.72, 0.16, 0.14) }, { n: '天竺葵', id: B.FLOWER, c: 0 },
      { n: '石板路', id: B.PATH, c: P(0.7, 0.68, 0.64) }, { n: '雪', id: B.SNOW, c: P(0.97, 0.98, 1.0) },
      { n: '栏杆', id: B.RAIL, c: P(0.42, 0.27, 0.15) }, { n: '灯', id: B.LAMP, c: 0 }
    );
    updateHeld();
  }
  const SWATCH = ['#6b4526', '#9e6b3d', '#c7c2b8', '#f4f0e0', '#5c4030', '#f2d27a', '#b82924', '#d8404a', '#b3ada3', '#f8fbff', '#6b4526', '#ffe9a0'];
  function updateHeld() { const h = HELD[S.held]; if (!h) return; $('heldName').textContent = h.n + '  [' + (S.held + 1) + '/' + HELD.length + ']'; $('heldSw').style.background = SWATCH[S.held]; }
  function cycleHeld(d) { if (!HELD.length) return; S.held = (S.held + d + HELD.length) % HELD.length; updateHeld(); }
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
    if (target) { outline.visible = true; outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5); } else outline.visible = false;
  }
  const p_reach = () => (player.fly ? 12 : 6.5);
  function breakBlock() {
    if (!target || target.y < 1) return;
    world.set(target.x, target.y, target.z, 0, 0); markDirty(target.x, target.z);
  }
  function placeBlock() {
    if (!target) return;
    const x = target.x + target.nx, y = target.y + target.ny, z = target.z + target.nz;
    if (y < 0 || y >= world.H || solidAt(x, y, z)) return;
    const pp = player.pos;
    if (x + 1 > pp.x - HW && x < pp.x + HW && z + 1 > pp.z - HW && z < pp.z + HW && y + 1 > pp.y && y < pp.y + PH) return;
    const h = HELD[S.held]; world.set(x, y, z, h.id, h.c); markDirty(x, z);
  }
  function pickBlock() {
    if (!target) return;
    const id = world.blocks[world.idx(target.x, target.y, target.z)];
    const i = HELD.findIndex((h) => h.id === id); if (i >= 0) { S.held = i; updateHeld(); }
  }

  /* ================= doors & seats ================= */
  function doorAt(x, y, z) { return world.doors.find((d) => d.x === x && d.z === z && (d.y === y || d.y + 1 === y)); }
  function toggleDoor(d) {
    if (d.open) {
      const pp = player.pos; if (Math.abs(pp.x - (d.x + 0.5)) < 0.8 && Math.abs(pp.z - (d.z + 0.5)) < 0.8 && pp.y < d.y + 2) { toast('先从门口让开～'); return; }
      world.set(d.x, d.y, d.z, B.DOOR, d.c); world.set(d.x, d.y + 1, d.z, B.DOOR, d.c); d.open = false; toast('🚪 关门');
    } else {
      d.c = world.cols[world.idx(d.x, d.y, d.z)];
      world.set(d.x, d.y, d.z, 0, 0); world.set(d.x, d.y + 1, d.z, 0, 0); d.open = true; toast('🚪 开门');
    }
    markDirty(d.x, d.z);
    if (window.__alpDoor) window.__alpDoor(d);
  }
  function nearDoor(r) { const p = player.pos; let best = null, bd = r; for (const d of world.doors) { const k = Math.hypot(p.x - (d.x + 0.5), p.z - (d.z + 0.5)); if (k < bd && Math.abs(p.y - d.y) < 2.2) { bd = k; best = d; } } return best; }
  function nearSeat(r) { const p = player.pos; let best = null, bd = r; for (const s2 of world.seats) { const k = Math.hypot(p.x - s2.x, p.z - s2.z); if (k < bd && Math.abs(p.y - s2.y) < 1.6) { bd = k; best = s2; } } return best; }
  function sitOn(s2) { S.sit = s2; player.pos.set(s2.x, s2.y, s2.z); player.vel.set(0, 0, 0); toast('🪑 坐下 · 移动即可站起来'); }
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
  function makeCow() {
    const g = new THREE.Group(), w = 0xf2efe6, b = 0x5a3a26;
    bx(g, 0.8, 0.7, 1.5, w, 0, 0.9, 0); bx(g, 0.55, 0.3, 0.6, b, 0.15, 1.05, 0.2); bx(g, 0.4, 0.3, 0.4, b, -0.22, 0.95, -0.4);
    bx(g, 0.5, 0.5, 0.5, w, 0, 1.15, 0.95); bx(g, 0.5, 0.22, 0.2, 0xd8a090, 0, 1.0, 1.22); bx(g, 0.1, 0.16, 0.1, 0xe8e0c0, 0.22, 1.45, 0.95); bx(g, 0.1, 0.16, 0.1, 0xe8e0c0, -0.22, 1.45, 0.95);
    bx(g, 0.18, 0.18, 0.12, 0xd8b030, 0, 0.82, 1.0);   // the bell
    for (const [x, z] of [[-0.25, -0.55], [0.25, -0.55], [-0.25, 0.55], [0.25, 0.55]]) bx(g, 0.18, 0.55, 0.18, w, x, 0.28, z);
    return g;
  }
  function spawnCows() {
    const P = world.pasture; if (!P.length) return;
    for (let i = 0; i < 6; i++) { const c = P[Math.floor(Math.random() * P.length)], g = makeCow(); scene.add(g); cows.push({ g, x: c[0] + 0.5, z: c[1] + 0.5, tx: c[0] + 0.5, tz: c[1] + 0.5, wait: rr(0, 4) }); }
  }
  function updateCows(dt, time) {
    const P = world.pasture;
    for (const c of cows) {
      if (c.wait > 0) { c.wait -= dt; c.g.children[3].rotation.x = Math.sin(time * 2 + c.x) > 0.3 ? 0.5 : 0; }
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
    { ic: '🏔️', tip: '山谷全景', act: () => teleport(TELE[TELE.length - 1]) }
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
      walk: 'WASD 移动 · 空格 跳 · Shift 冲刺<br>E / 右键门或椅子：开门 · 坐下<br>左键 拆方块 · 右键 放方块 · Q/R 换方块<br>F / 双击空格：飞行',
      fly: 'WASD 飞行 · 空格 上升 · C/Shift 下降<br>Ctrl 加速 · 左键拆 · 右键放 · F 落地'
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
    for (const l of world.landmarks) { const d = Math.hypot(cp.x - l.x, cp.z - l.z); if (d < l.r && d < bd) { bd = d; best = l; } }
    if (best !== lastLm) {
      lastLm = best;
      if (best) { $('bannerT').textContent = best.name; $('bannerS').textContent = best.en; $('banner').classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => $('banner').classList.remove('show'), 3800); }
    }
  }

  /* ================= camera per mode ================= */
  const _la = new V3(), _tc = new V3(), _tt = new V3();
  function updateCamera(dt) {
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
        if (mv) standUp(); else { player.vel.set(0, 0, 0); camera.position.set(S.sit.x, S.sit.y + 0.95, S.sit.z); camera.rotation.set(player.pitch, player.yaw, 0); camera.updateProjectionMatrix(); return; }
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
  function updateShadow() {
    if (!S.shadows) return;
    const ctr = _c.copy(S.mode === 'tour' ? player.pos : camera.position);
    _r.crossVectors(_up, lightDir).normalize(); _u.crossVectors(lightDir, _r).normalize();
    const tex = (SH * 2) / sun.shadow.mapSize.x;
    const a = Math.round(ctr.dot(_r) / tex) * tex, b = Math.round(ctr.dot(_u) / tex) * tex, d = ctr.dot(lightDir);
    ctr.set(0, 0, 0).addScaledVector(_r, a).addScaledVector(_u, b).addScaledVector(lightDir, d);
    sun.target.position.copy(ctr);
    sun.position.copy(ctr).addScaledVector(lightDir, 200);
    sun.target.updateMatrixWorld();
  }
  function updateLamps() {
    if (nightF < 0.05) return;
    const cp = camera.position, arr = world.lamps, best = [];
    for (let i = 0; i < arr.length; i++) {
      const l = arr[i], d = (l[0] - cp.x) ** 2 + (l[1] - cp.y) ** 2 + (l[2] - cp.z) ** 2;
      if (best.length < 4 || d < best[best.length - 1][0]) { best.push([d, l]); best.sort((p, q) => p[0] - q[0]); if (best.length > 4) best.pop(); }
    }
    best.forEach((b, i) => lampLights[i].position.set(b[1][0], b[1][1] + 0.4, b[1][2]));
  }

  /* ================= visual v2: lamp glow, far ridges, water depth, desktop HDR post pass ================= */
  const v2GlowU = { uNight: { value: 0 }, uScale: { value: 400 }, uCol: { value: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(2.2) } };
  function v2LampGlow() {   // one soft additive halo per lamp: one draw call, lit at dusk and night
    const L = world.lamps || []; if (!L.length) return;
    const pos = new Float32Array(L.length * 3);
    L.forEach((l, i) => { pos[i * 3] = l[0]; pos[i * 3 + 1] = l[1] + 0.45; pos[i * 3 + 2] = l[2]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: v2GlowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(uScale * 2.6 / -mv.z, 2.0, 96.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uNight; uniform vec3 uCol; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; float a = exp(-r * 5.0) + exp(-r * 40.0) * 1.5; gl_FragColor = vec4(uCol * a * uNight, 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
  }
  function v2Ridge(o) {   // a ring of distant peaks beyond the map: fogged by distance into blue silhouettes
    const N = 220, cx = world.W / 2, cz = world.D / 2, P = [], C = [], I = [];
    const hs = (i) => { const a = Math.sin(i * 12.9898 + o.seed) * 43758.5453; return a - Math.floor(a); };
    const nz = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hs(i), hs(i + 1), u); };
    const rock = new THREE.Color(o.rock), snow = new THREE.Color(o.snow), wood = new THREE.Color(o.forest);
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, s = i / N * 24;
      let h = 0.55 * nz(s) + 0.3 * nz(s * 2.3 + 7) + 0.15 * Math.abs(nz(s * 6.1 + 3) * 2 - 1);
      h = Math.pow(h, 1.6) * o.h;
      const r = o.r * (1 + 0.12 * (nz(s * 0.7 + 11) - 0.5)), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const top = o.base + 8 + h, mid = o.base + 8 + h * 0.45;
      P.push(x, o.base - 4, z, x, mid, z, x, top, z);
      const sc = top > o.snowY ? snow : rock;
      C.push(wood.r, wood.g, wood.b, rock.r, rock.g, rock.b, sc.r, sc.g, sc.b);
      if (i < N) { const k = i * 3; I.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.frustumCulled = false; scene.add(m);
  }
  function v2Depth() {   // water depth from the height map: shallows turn turquoise, foam at the shore
    const W = world.W, D = world.D, d = new Uint8Array(W * D * 4);
    for (let i = 0; i < W * D; i++) { const v = Math.max(0, Math.min(255, Math.round((VW.WATER_Y - world.topH[i]) / 16 * 255))); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, W, D, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const u = waterMat.uniforms; u.uDepth.value = t; u.uMap.value.set(0, 0, W, D); u.uHasDepth.value = 1;
  }
  function v2Boot() {
    lampLights.forEach((l) => l.color.convertSRGBToLinear());
    matGlow.userData.v2lin = true; cloudMat.userData.v2lin = true;
    sunSprite.material.visible = false; cloudMat.visible = false;   // the sky shader draws the sun disc and the clouds
    if (V2W.far) {   // a meadow beyond the map with a hole over it (the lake and valley floor stay visible)
      const sh = new THREE.Shape([new THREE.Vector2(-3000, -3000), new THREE.Vector2(3000, -3000), new THREE.Vector2(3000, 3000), new THREE.Vector2(-3000, 3000)]);
      sh.holes.push(new THREE.Path([new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.5, -world.D + 0.5), new THREE.Vector2(world.W - 0.5, -world.D + 0.5), new THREE.Vector2(world.W - 0.5, -0.5)]));
      const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), farFloor.material); f.rotation.x = -Math.PI / 2; f.position.y = farFloor.position.y; f.receiveShadow = true;
      farFloor.visible = false; scene.add(f);
    }
    if (V2W.ridge) v2Ridge(V2W.ridge);
    v2Depth(); v2LampGlow(); v2Linearize();
    setInterval(v2Linearize, 2000);   // materials added later (exhibits, the shell's signs) get the same treatment
  }
  const V2P = !V2.post ? null : (function () {
    const gl2 = renderer.capabilities.isWebGL2;
    const type = (gl2 || renderer.extensions.get('OES_texture_half_float')) ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const main = (gl2 && THREE.WebGLMultisampleRenderTarget) ? new THREE.WebGLMultisampleRenderTarget(1, 1, { type }) : new THREE.WebGLRenderTarget(1, 1, { type });
    if (main.isWebGLMultisampleRenderTarget) main.samples = 4;
    const rt = () => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, stencilBuffer: false });
    const a1 = rt(), b1 = rt(), a2 = rt(), b2 = rt();
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const VS = 'precision highp float; attribute vec3 position; varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mk = (fs, uni) => new THREE.RawShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + fs, depthTest: false, depthWrite: false });
    const mBright = mk('uniform sampler2D tSrc; uniform vec2 uPx; uniform float uThr; void main(){ vec3 c = texture2D(tSrc, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, 1.0)).rgb; c *= 0.25; c = min(c, vec3(40.0)); float l = max(c.r, max(c.g, c.b)); float k = max(l - uThr, 0.0); k = k * k / (k + 0.6); gl_FragColor = vec4(c * (k / max(l, 1e-4)), 1.0); }',
      { tSrc: { value: null }, uPx: { value: new THREE.Vector2() }, uThr: { value: V2W.thr } });
    const mBlur = mk('uniform sampler2D tSrc; uniform vec2 uDir; void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.227; c += (texture2D(tSrc, vUv + uDir * 1.385).rgb + texture2D(tSrc, vUv - uDir * 1.385).rgb) * 0.316; c += (texture2D(tSrc, vUv + uDir * 3.231).rgb + texture2D(tSrc, vUv - uDir * 3.231).rgb) * 0.070; gl_FragColor = vec4(c, 1.0); }',
      { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
    const mFinal = mk('uniform sampler2D tScene; uniform sampler2D tB1; uniform sampler2D tB2; uniform float uExpo; uniform float uBloom; uniform float uVig; uniform float uSat; uniform vec3 uTint; uniform float uSeed;\n' +
      'vec3 RRTAndODTFit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }\n' +
      'vec3 aces(vec3 c){ mat3 im = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777)); mat3 om = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602)); c *= uExpo / 0.6; c = im * c; c = RRTAndODTFit(c); c = om * c; return clamp(c, 0.0, 1.0); }\n' +
      'void main(){ vec3 c = texture2D(tScene, vUv).rgb; vec3 bl = texture2D(tB1, vUv).rgb * 0.6 + texture2D(tB2, vUv).rgb * 0.8;\n' +
      ' c += bl * uBloom; c *= uTint;\n' +
      ' c = aces(c);\n' +
      ' float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, uSat), 0.0);\n' +
      ' vec2 q = vUv - 0.5; c *= 1.0 - uVig * dot(q, q) * 1.6;\n' +
      ' c = mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));\n' +
      ' c += (fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;\n' +
      ' gl_FragColor = vec4(c, 1.0); }',
      { tScene: { value: main.texture }, tB1: { value: a1.texture }, tB2: { value: a2.texture }, uExpo: { value: V2W.expo }, uBloom: { value: V2W.bloom }, uVig: { value: 0.55 }, uSat: { value: V2W.sat }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSeed: { value: 0 } });
    const quad = new THREE.Mesh(tri, mBright); quad.frustumCulled = false;
    const qScene = new THREE.Scene(); qScene.add(quad);
    const ocam = new THREE.Camera(), size = new THREE.Vector2();
    let w0 = 0, h0 = 0;
    function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, ocam); }
    return {
      uThr: mBright.uniforms.uThr, uBloom: mFinal.uniforms.uBloom,
      render() {
        renderer.getDrawingBufferSize(size);
        if (size.x !== w0 || size.y !== h0) {
          w0 = size.x; h0 = size.y; main.setSize(w0, h0);
          const w4 = Math.max(1, w0 >> 2), h4 = Math.max(1, h0 >> 2), w8 = Math.max(1, w0 >> 3), h8 = Math.max(1, h0 >> 3);
          a1.setSize(w4, h4); b1.setSize(w4, h4); a2.setSize(w8, h8); b2.setSize(w8, h8);
        }
        renderer.setRenderTarget(main); renderer.render(scene, camera);
        mBright.uniforms.tSrc.value = main.texture; mBright.uniforms.uPx.value.set(1 / w0, 1 / h0); pass(mBright, a1);
        const bd = mBlur.uniforms.uDir.value, bs = mBlur.uniforms.tSrc;
        bs.value = a1.texture; bd.set(1 / a1.width, 0); pass(mBlur, b1);
        bs.value = b1.texture; bd.set(0, 1 / a1.height); pass(mBlur, a1);
        bs.value = a1.texture; bd.set(1 / a2.width * 1.5, 0); pass(mBlur, b2);
        bs.value = b2.texture; bd.set(0, 1 / a2.height * 1.5); pass(mBlur, a2);
        mFinal.uniforms.uSeed.value = (mFinal.uniforms.uSeed.value + 17.3) % 1000;
        pass(mFinal, null);
      }
    };
  })();
  function v2Render() {
    if (!V2P) { renderer.render(scene, camera); return; }
    V2P.uThr.value = lerp(V2W.thr, 0.9, nightF); V2P.uBloom.value = V2W.bloom * (1 + 0.9 * nightF);   // dusk/night: windows and lamps bloom
    V2P.render();
  }

  /* ================= main loop ================= */
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 60;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    S.elapsed += dt;
    if (S.auto) S.time = (S.time + dt * 0.12) % 24;
    updateCamera(dt);
    updateSky(camera.position);
    waterMat.uniforms.uTime.value = S.elapsed;
    // (visual v2: the lake plane stays on the Bergsee; the meadow beyond the map has a hole over the map)
    farFloor.position.x = waterMesh.position.x; farFloor.position.z = waterMesh.position.z;
    updateNPCs(dt, S.elapsed); updateBirds(dt, S.elapsed); updateFlags(S.elapsed); updateSmoke(S.elapsed); updateCows(dt, S.elapsed);
    updateTarget();
    updateShadow();
    S.lampT -= dt; if (S.lampT <= 0) { S.lampT = 0.35; updateLamps(); }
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
    v2Render();
  }

  /* ================= boot ================= */
  const setLoad = (msg, p) => { $('loadMsg').textContent = msg; $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; };
  async function boot() {
    try {
      setLoad('堆起雪山、铺开草坡…', 0.04); await nextFrame();
      world = window.__alpWorld || VW.create(1291); window.__alpWorld = world;
      if (window.__alpApply) window.__alpApply(world, null);   // My World: this island's own edits on the world
      window.__alpine = { controls: consoleControls, world, player, scene, camera, S, setMode, teleport, markDirty, interact, toggleDoor, sitOn };
      { const l = world.landmarks.find((q) => q.id === 'lake'); if (l) { waterMesh.position.x = l.x + 6; waterMesh.position.z = l.z + 2; } }
      player.pos.set(world.spawn.x, world.spawn.y, world.spawn.z);
      setLoad('烘焙像素贴图…', 0.16); await nextFrame();
      const atlas = new THREE.CanvasTexture(AlpineTex.buildCanvas());
      atlas.magFilter = THREE.NearestFilter; atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false; atlas.encoding = THREE.sRGBEncoding;
      matWorld.map = atlas; matGlow.map = atlas; matLit.map = atlas; matWorld.needsUpdate = true; matGlow.needsUpdate = true; matLit.needsUpdate = true;
      CX = Math.ceil(world.W / CH); CZ = Math.ceil(world.D / CH);
      const total = CX * CZ; let done = 0;
      for (let cz = 0; cz < CZ; cz++) for (let cx = 0; cx < CX; cx++) {
        meshChunk(cx, cz); done++;
        if (done % 3 === 0) { setLoad('搭建木屋与松林 ' + done + '/' + total, 0.2 + 0.6 * done / total); await nextFrame(); }
      }
      setLoad('村民、奶牛与炊烟…', 0.86); await nextFrame();
      spawnNPCs(); makeNPCMeshes(); spawnBirds(); spawnFlags(); spawnSmoke(); spawnCows();
      buildHeld(); buildMinimap(); buildTele(); initTour(); buildHotbar();
      v2Boot();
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
