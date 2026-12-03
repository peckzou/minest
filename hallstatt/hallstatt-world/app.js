/* Hallstatt Voxel — main application: renderer, sky/day-night, lake water, player, boats, crowds, UI. */
(function () {
  'use strict';
  const VW = window.HallstattWorld, B = VW.B;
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
  const V2W = { expo: 1.0, sun: 1.0, hemi: 1.15, cloud: 0.55, bounce: 0x5c7248, fogBlue: 0.3, mist: [0.0022, 18, 0.22], wave: 0.6, bloom: 0.5, thr: 2.4, sat: 1.1, far: false,
    ridge: { seed: 7.7, mistR: 190, layers: [{ r: 250, w: 110, h: 118, na: 360, nr: 20, f: 22, g: 26 }, { r: 360, w: 140, h: 170, na: 300, nr: 12, f: 18, g: 34 }, { r: 520, w: 180, h: 230, na: 240, nr: 10, f: 14, g: 44 }] } };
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
  scene.fog = new THREE.FogExp2(0xbcd0d8, 0.0022);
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
  const S = { mode: 'tour', time: parseFloat(qs.get('t')) || 17.4, auto: qs.get('auto') === '1', shadows: wantShadow, tourT: 0, hudT: 0, lampT: 0, held: 0, locked: false, elapsed: 0 };
  const keys = Object.create(null);
  let consoleInput = {};   /* My World 71: the console's Walk in (as in Santorini) */
  const consoleControls = {
    input: function (next) { consoleInput = Object.assign({}, next); },
    stop: function () { consoleInput = {}; for (const k in keys) keys[k] = false; joy.x = joy.y = 0; touchBtn.jump = touchBtn.down = false; player.vel.set(0, 0, 0); }
  };
  const player = { pos: new V3(118.5, 23, 112.5), vel: new V3(), yaw: Math.PI / 2, pitch: -0.05, onGround: false, swim: false, fly: false, stepOff: 0, lastSpace: 0, climbT: 0 };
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
  const farFloor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x0d2a30 }));
  farFloor.rotation.x = -Math.PI / 2; farFloor.position.y = 0.9;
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
      uDepth: { value: null }, uMap: { value: new THREE.Vector4(0, 0, 1, 1) }, uHasDepth: { value: 0 }, uWave: { value: V2W.wave }, uFB: { value: V2W.fogBlue },
      // visual v2.1: the lake mirrors the mountains (analytic ring beyond the map + a short march over the map's height/colour map on desktop)
      uHM: { value: null }, uHasHM: { value: 0 }, uWY: { value: VW.WATER_Y }, uRefL: { value: new THREE.Color() }, uRefF: { value: new THREE.Color() }, uRefR: { value: new THREE.Color() },
      uAerC: { value: new THREE.Color() }, uMistC: { value: new THREE.Color() }, uRing: { value: V2W.ridge ? V2W.ridge.mistR + 20 : 0 }
    }, V2U, V2INV),
    vertexShader: 'varying vec3 vW; varying float vD; varying vec3 vV2Dir; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vV2Dir = w.xyz - cameraPosition; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFog; uniform float uFogD; uniform float uNight;\n' +
      'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGlow; uniform vec3 uFoam; uniform sampler2D uDepth; uniform vec4 uMap; uniform float uHasDepth; uniform float uWave;\n' +
      'varying vec3 vW; varying float vD; uniform float uFB;\n' +
      'uniform sampler2D uHM; uniform float uHasHM; uniform float uWY; uniform vec3 uRefL; uniform vec3 uRefF; uniform vec3 uRefR; uniform vec3 uAerC; uniform vec3 uMistC; uniform float uRing;\n' + V2FOG_PARS + V2GL_NOISE + V2INV_GL +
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
      ' float mw = 0.0;\n' +
      ' if (uRing > 0.0) {\n' +
      '  vec3 Rm = reflect(-V, normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.8))); Rm.y = abs(Rm.y);\n' +
      '  float rl = max(length(Rm.xz), 1e-3); vec2 rh = Rm.xz / rl; float sy = Rm.y / rl;\n' +
      '  vec2 oc = p - uMap.xy - uMap.zw * 0.5; float bq = dot(oc, rh), cq = dot(oc, oc) - uRing * uRing; float sR = -bq + sqrt(max(bq * bq - cq, 0.0));\n' +
      '  vec2 hp = oc + rh * sR; float az = atan(hp.y, hp.x);\n' +
      '  float crest = 50.0 + 80.0 * (vn(vec2(az * 6.0, 1.3)) * 0.7 + vn(vec2(az * 17.0, 4.1)) * 0.3); float hy = sy * sR;\n' +
      '  float mk = 1.0 - smoothstep(crest * 0.7, crest, hy);\n' +
      '  vec3 mc = mix(uRefF, uRefR, smoothstep(25.0, 75.0, hy));\n' +
      '  float fm = 1.0 - exp(-(sR + vD) * uFogD * 0.62); mc = mix(mc, uAerC, clamp(fm * fm * (3.0 - 2.0 * fm) * 0.92, 0.0, 1.0));\n' +
      '  mc = mix(mc, uMistC, exp(-max(hy, 0.0) / 10.0) * 0.7);\n' +
      '  sky = mix(sky, mc, mk); mw = mk * 0.42;\n' +
      '#if V2HI == 1\n' +
      '  if (uHasHM > 0.5) { float oc2 = 0.0; vec3 tc = vec3(0.0); float fs = 1.0;\n' +
      '   for (int i = 1; i <= 22; i++) { float s = float(i) * 8.0 + float(i * i) * 0.12; vec2 q = (p + rh * s - uMap.xy) / uMap.zw;\n' +
      '    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) break;\n' +
      '    vec4 hm = texture2D(uHM, q); float o = smoothstep(-2.0, 4.0, hm.a * 128.0 - uWY - sy * s) * (1.0 - oc2);\n' +
      '    tc += mix(hm.rgb * hm.rgb, vec3(0.03, 0.06, 0.045), 0.55) * o; fs = mix(fs, s, o / max(oc2 + o, 1e-3)); oc2 += o; if (oc2 > 0.98) break; }\n' +
      '   if (oc2 > 0.0) { tc = tc / oc2 * uRefL; float ft = 1.0 - exp(-(fs + vD) * uFogD * 0.62); sky = mix(sky, mix(tc, uAerC, ft * 0.8), oc2); mw = mix(mw, 0.45, oc2); } }\n' +
      '#endif\n' +
      ' }\n' +
      ' float depth = 9.0; vec2 uv = (p - uMap.xy) / uMap.zw;\n' +
      ' if (uHasDepth > 0.5 && uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) depth = texture2D(uDepth, uv).r * 16.0;\n' +
      ' float k = 1.0 - exp(-depth * 0.55);\n' +
      ' vec3 body = mix(uShallow, uDeep, k);\n' +
      ' vec3 col = mix(body, sky, F);\n' +
      ' col = mix(col, sky, mw * (1.0 - F));\n' +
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
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat);
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.y = VW.WATER_Y; waterMesh.renderOrder = 5; waterMesh.frustumCulled = false;
  scene.add(waterMesh);

  const v2RU = {
    uSunDir: { value: new V3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uSkyC: { value: new THREE.Color() }, uGndC: { value: new THREE.Color() },
    uFogC: { value: new THREE.Color() }, uAerC: { value: new THREE.Color() }, uHazeC: { value: new THREE.Color() }, uMistC: { value: new THREE.Color() },
    uFogD: { value: 0.0028 }, uWY: { value: VW.WATER_Y }, uV2Sun: V2U.uV2Sun, uTime: { value: 0 }
  };
  /* ================= time of day ================= */
  // [time, skyTop, skyHorizon, waterDeep, waterShallow] — alpine lake: deep teal-green water
  const KEYS = [
    [0, 0x050811, 0x0e1626, 0x03130f, 0x0a241f],
    [5, 0x0a1126, 0x2b2c4a, 0x05221c, 0x0e342c],
    [6.3, 0x3a5ea0, 0xf1b486, 0x0e3a30, 0x2a6a58],
    [8, 0x3a86d6, 0xc6dde4, 0x104a3c, 0x2a8a70],
    [12, 0x2f84e2, 0xbcdbe0, 0x0e5244, 0x2a9a7c],
    [16.5, 0x3384d8, 0xc2dde0, 0x104a3e, 0x2a927a],
    [18, 0x4a74c0, 0xf6c288, 0x123e34, 0x2c7a66],
    [19.2, 0x33386e, 0xe68a5c, 0x0a2620, 0x1c4a3e],
    [20.6, 0x101838, 0x352f52, 0x05201a, 0x0e342c],
    [24, 0x050811, 0x0e1626, 0x03130f, 0x0a241f]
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
    const t = window.MinestOiaEditor && window.MinestOiaEditor.active && window.MinestOiaEditor.daylight ? 12 : ((S.time % 24) + 24) % 24;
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
    const under = cam.y < VW.WATER_Y - 0.05;
    if (under) { scene.fog.color.setRGB(0.07, 0.28, 0.4).multiplyScalar(0.3 + dayF * 0.7); scene.fog.density = 0.07; }
    else { scene.fog.color.copy(cHor); scene.fog.density = 0.0028; }
    renderer.setClearColor(scene.fog.color);
    V2U.uV2Mist.value.x = under ? 0 : V2W.mist[0];
    waterMesh.visible = !under;
    const wu = waterMat.uniforms;
    wu.uSunDir.value.copy(lightDir); wu.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.45);
    wu.uTop.value.copy(v2DTop); wu.uHor.value.copy(v2DHor); wu.uGlow.value.copy(v2SunFog).multiplyScalar(smooth(-0.15, 0.05, e));
    wu.uFoam.value.copy(hemi.color).multiplyScalar(hemi.intensity * 0.9).add(v2C.copy(sun.color).multiplyScalar(sun.intensity * 0.3 * Math.max(0, e)));
    wu.uSky.value.copy(cHor).lerp(cTop, 0.35); wu.uDeep.value.copy(cDeep); wu.uShallow.value.copy(cShal);
    wu.uFog.value.copy(cHor); wu.uFogD.value = scene.fog.density; wu.uNight.value = nightF;
    if (V2W.ridge) v2RidgeTick();
    // celestial sprites & stars follow the camera
    sunSprite.position.copy(cam).addScaledVector(sunDir, 900); sunSprite.lookAt(cam);
    moonSprite.position.copy(cam).addScaledVector(sunDir, -900); moonSprite.lookAt(cam);
    sunSprite.visible = e > -0.12; moonSprite.visible = e < 0.1;
    skyMesh.position.copy(cam); stars.position.copy(cam);
    starMat.opacity = clamp(nightF * 1.1 - 0.1, 0, 0.95);
    cloudMesh.visible = !(window.MinestOiaEditor && window.MinestOiaEditor.active);   /* 71 clouds */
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
    const g = HallstattMesher.buildChunk(world, cx, cz, CH);
    if (rec.opaque) { worldGroup.remove(rec.opaque); rec.opaque.geometry.dispose(); rec.opaque = null; }
    if (rec.glow) { worldGroup.remove(rec.glow); rec.glow.geometry.dispose(); rec.glow = null; }
    if (g.opaque) { const m = new THREE.Mesh(g.opaque, matWorld); m.castShadow = m.receiveShadow = true; rec.opaque = m; worldGroup.add(m); }
    if (g.glow) { const m = new THREE.Mesh(g.glow, matGlow); m.castShadow = true; rec.glow = m; worldGroup.add(m); }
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
  const stripeMat = new THREE.MeshLambertMaterial({
    map: pixelTex(8, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f4f0' : '#1b2a5c'; x.fillRect(0, i, 8, 1); } })
  });

  /* ================= boats ================= */
  const boats = [];
  const rideBoats = [];
  const HULLS = [0xf4f4f0, 0x1f55b5, 0xc83a2c, 0xe8b028];
  const awnMat = new THREE.MeshLambertMaterial({
    map: pixelTex(8, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f6f6f2' : '#1f55b5'; x.fillRect(0, i, 8, 1); } })
  });

  function addPerson(parent, x, y, z, shirt, hat) {
    const skin = pickOf([0xf0c8a0, 0xe0b48c, 0xc99a74, 0x8d5a3a]);
    bx(parent, 0.3, 0.5, 0.2, 0x2a3a5c, x, y + 0.25, z);
    bx(parent, 0.38, 0.5, 0.24, shirt, x, y + 0.75, z);
    bx(parent, 0.28, 0.28, 0.28, skin, x, y + 1.14, z);
    if (hat) { bx(parent, 0.5, 0.05, 0.5, hat, x, y + 1.31, z); bx(parent, 0.3, 0.12, 0.3, hat, x, y + 1.38, z); }
  }

  // wooden alpine rowboat / small fishing boat (Fuhr) with a little cabin
  function makeCaique(hull) {
    const g = new THREE.Group();
    const wood = 0x8a5a32, white = 0xf6f6f2, blue = 0x1f55b5;
    bx(g, 1.7, 0.55, 5.4, hull, 0, 0.27, 0);
    bx(g, 1.2, 0.5, 1.5, hull, 0, 0.42, 3.1); bx(g, 0.7, 0.5, 1.0, hull, 0, 0.7, 4.0);
    bx(g, 1.3, 0.5, 1.3, hull, 0, 0.42, -3.0);
    bx(g, 1.5, 0.06, 4.9, wood, 0, 0.58, 0);
    bx(g, 0.1, 0.22, 5.6, white, 0.85, 0.66, 0.2); bx(g, 0.1, 0.22, 5.6, white, -0.85, 0.66, 0.2);
    bx(g, 1.1, 0.9, 1.5, white, 0, 1.06, -1.3);
    bx(g, 1.12, 0.28, 1.0, 0x24344c, 0, 1.2, -1.3);
    bx(g, 1.3, 0.1, 1.7, blue, 0, 1.55, -1.3);
    bx(g, 0.12, 2.4, 0.12, wood, 0, 1.8, 1.7);
    bx(g, 0.03, 0.45, 0.7, blue, 0, 2.8, 2.05);
    bx(g, 0.14, 0.2, 0.14, 0xffd070, 0, 1.0, 4.35);
    bx(g, 0.35, 0.3, 0.35, 0xe8602a, 0.45, 0.75, 0.7); bx(g, 0.35, 0.3, 0.35, 0xe8602a, -0.4, 0.75, 0.25);
    bx(g, 0.5, 0.25, 0.5, 0xb98a58, 0.35, 0.72, -3.0);
    if (Math.random() < 0.75) addPerson(g, -0.35, 0.6, 0.9, pickOf([0xf0f0ea, 0xc03a2e, 0x2f5fb8]), 0x1f55b5);
    const root = new THREE.Group(); root.add(g);
    return { root, inner: g, kind: 'caique', eye: [0.45, 2.3, 2.4] };
  }

  const sailGeo = (function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, 4.4, 0, 0, 0, -2.4]), 3));
    g.computeVertexNormals(); return g;
  })();
  // larger wooden lake tour boat used for Hallstätter See cruises
  function makeGulet() {
    const g = new THREE.Group();
    const wood = 0x7a4a28, deck = 0xb98a58, white = 0xf6f6f2, blue = 0x1f55b5, cream = 0xf7f2e4;
    bx(g, 3.0, 1.1, 10.5, wood, 0, 0.55, 0);
    bx(g, 2.4, 1.0, 2.6, wood, 0, 0.7, 6.2); bx(g, 1.4, 0.9, 1.8, wood, 0, 1.0, 8.0); bx(g, 0.5, 0.7, 1.4, wood, 0, 1.55, 9.4);
    bx(g, 2.6, 0.08, 9.6, deck, 0, 1.12, 0);
    bx(g, 0.12, 0.4, 10.4, white, 1.45, 1.32, 0); bx(g, 0.12, 0.4, 10.4, white, -1.45, 1.32, 0);
    bx(g, 2.4, 1.3, 3.0, white, 0, 1.8, -3.4); bx(g, 2.42, 0.35, 2.4, 0x24344c, 0, 1.95, -3.4); bx(g, 2.6, 0.12, 3.2, deck, 0, 2.5, -3.4);
    for (const [px, pz] of [[0.95, -0.9], [-0.95, -0.9], [0.95, 1.9], [-0.95, 1.9]]) bx(g, 0.1, 1.45, 0.1, wood, px, 1.85, pz);
    bx(g, 2.2, 0.08, 3.0, awnMat, 0, 2.62, 0.5);
    bx(g, 0.2, 9, 0.2, wood, 0, 5.6, 1.4); bx(g, 0.16, 7, 0.16, wood, 0, 4.6, 5.0);
    const mk = (sx, sy, sz, px, py, pz, flip) => {
      const m = new THREE.Mesh(sailGeo, new THREE.MeshLambertMaterial({ color: cream, side: THREE.DoubleSide }));
      m.scale.set(1, sy, sz); m.position.set(px, py, pz); if (flip) m.rotation.y = Math.PI; m.castShadow = true; g.add(m); return m;
    };
    mk(1, 1.8, 2.6, 0, 1.9, 1.4); mk(1, 1.3, 1.6, 0, 1.7, 5.0); mk(1, 1.4, 1.7, 0, 1.9, 5.2, true);
    bx(g, 0.1, 1.6, 0.1, wood, 0, 2.0, -4.9); bx(g, 0.03, 0.5, 0.8, blue, 0, 3.0, -5.3);
    addPerson(g, 0.7, 1.15, 0.2, 0xd04040, 0xe8d49a); addPerson(g, -0.6, 1.15, 0.9, 0x3a6ad0, null);
    addPerson(g, 0.3, 1.15, 1.6, 0xf0e0b0, 0xf6f6f2); addPerson(g, -0.8, 1.15, -0.3, 0xe0a030, null);
    addPerson(g, 0.0, 1.15, -5.0, 0xf6f6f2, 0x1f55b5);
    const root = new THREE.Group(); root.add(g);
    return { root, inner: g, kind: 'gulet', eye: [1.0, 2.85, 6.6] };
  }

  function makeFerry() {
    const g = new THREE.Group();
    bx(g, 3.2, 0.9, 11, 0xf2f2ee, 0, 0.45, 0);
    bx(g, 2.5, 0.8, 1.6, 0xf2f2ee, 0, 0.45, 6.2); bx(g, 1.6, 0.7, 1.2, 0xf2f2ee, 0, 0.5, 7.4);
    bx(g, 3.24, 0.22, 11.04, 0x1f3f8a, 0, 0.62, 0);
    bx(g, 3.26, 0.1, 11.06, 0xe0b020, 0, 0.82, 0);
    bx(g, 2.8, 1.3, 7.6, 0xf6f6f2, 0, 1.55, -0.6);
    bx(g, 2.86, 0.55, 7.2, 0x24344c, 0, 1.7, -0.6);
    bx(g, 2.9, 0.1, 8.0, 0xdadad6, 0, 2.25, -0.6);
    bx(g, 2.2, 0.8, 1.6, 0xf6f6f2, 0, 1.45, 4.0); bx(g, 2.0, 0.4, 0.2, 0x24344c, 0, 1.7, 4.85);
    bx(g, 0.3, 0.9, 0.3, 0x1f3f8a, 0.9, 2.7, -4.2);
    for (let i = -3; i <= 3; i++) { bx(g, 0.1, 0.3, 0.3, 0xdddddd, 1.62, 1.05, i * 1.4); bx(g, 0.1, 0.3, 0.3, 0xdddddd, -1.62, 1.05, i * 1.4); }
    const root = new THREE.Group(); root.add(g);
    return { root, inner: g, kind: 'ferry' };
  }

  function addRoute(points, kind, opts) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new V3(p[0], 0, p[1])), false, 'centripetal');
    const L = curve.getLength();
    const b = kind === 'caique' ? makeCaique(opts.hull) : kind === 'gulet' ? makeGulet() : makeFerry();
    b.curve = curve; b.L = L; b.a = opts.a == null ? 4 : opts.a; b.b = L - (opts.b == null ? 4 : opts.b);
    b.speed = opts.speed || 3; b.u0 = opts.u0 || 0; b.lat = opts.lat == null ? 0 : opts.lat; b.phase = Math.random() * 6.28;
    b.yaw = 0; b.pos = new V3(); b.dir = 1; b.heading = 0;
    scene.add(b.root); boats.push(b);
    if (b.eye) rideBoats.push(b);
    return b;
  }
  function addMoored() {
    for (const m of world.moorings) {
      const b = makeCaique(HULLS[m.color % HULLS.length]);
      b.root.position.set(m.x, VW.WATER_Y - 0.25, m.z);
      b.root.rotation.y = m.yaw + (Math.random() - 0.5) * 0.06;
      b.phase = Math.random() * 6.28; b.moored = true;
      scene.add(b.root); boats.push(b);
    }
  }
  const _p = new V3(), _t = new V3();
  function updateBoats(dt, time) {
    for (const b of boats) {
      if (b.moored) {
        b.inner.position.y = Math.sin(time * 1.4 + b.phase) * 0.035;
        b.inner.rotation.z = Math.sin(time * 1.1 + b.phase) * 0.025;
        continue;
      }
      const span = b.b - b.a;
      const u = (b.u0 + time * b.speed) % (2 * span);
      const ph = u / span;
      const p = ph < 1 ? ph : 2 - ph;
      const f = p - 0.5 * Math.sin(2 * Math.PI * p) / (2 * Math.PI);
      const s = b.a + span * f;
      const dir = ph < 1 ? 1 : -1;
      const uu = clamp(s / b.L, 0, 1);
      b.curve.getPointAt(uu, _p); b.curve.getTangentAt(uu, _t);
      const nx = -_t.z, nz = _t.x;
      const lat = b.lat * clamp(Math.sin(Math.PI * ph) * 6, -1, 1);
      const px = _p.x + nx * lat, pz = _p.z + nz * lat;
      const target = Math.atan2(_t.x * dir, _t.z * dir);
      if (!b.init) { b.heading = target; b.init = true; }
      b.heading += wrapAngle(target - b.heading) * (1 - Math.exp(-2.2 * dt));
      b.pos.set(px, VW.WATER_Y - (b.kind === 'gulet' ? 0.45 : b.kind === 'ferry' ? 0.3 : 0.25), pz);
      b.root.position.copy(b.pos); b.root.rotation.y = b.heading;
      b.inner.position.y = Math.sin(time * 1.6 + b.phase) * 0.03;
      b.inner.rotation.z = Math.sin(time * 1.2 + b.phase) * 0.02 + (b.kind === 'gulet' ? 0.05 : 0);
      b.inner.rotation.x = Math.sin(time * 1.9 + b.phase) * 0.012;
    }
  }

  /* ================= people (instanced voxel villagers) ================= */
  const NPC_N = isTouch ? 50 : 100;
  const npcs = [];
  const PART = {
    body: { w: 0.52, h: 0.72, d: 0.3 }, head: { w: 0.36, h: 0.36, d: 0.36 }, hair: { w: 0.4, h: 0.14, d: 0.4 },
    leg: { w: 0.22, h: 0.62, d: 0.24 }, arm: { w: 0.15, h: 0.62, d: 0.2 }
  };
  let npcMeshes = null;
  const dummy = new THREE.Object3D();
  const SHIRTS = [0xc03a2e, 0x2f5fb8, 0xf1e4c0, 0x2f8a5e, 0xe3a72f, 0x6f3fa0, 0x1f1f26, 0xd96aa0, 0x3aa5b8, 0xf5f5f0, 0xb0602c];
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
      const crowd = npcs.length < NPC_N * 0.5;
      const cz0 = crowd ? Math.floor(world.D / 2) - 30 : 24, cz1 = crowd ? Math.floor(world.D / 2) + 36 : world.D - 24;
      const z = Math.floor(rr(cz0, cz1));
      const sh = Math.round(world.XC(z));
      const x = Math.floor(rr(sh + 2, sh + 30));
      if (x < 2 || x >= world.W - 2 || !world.walk[x + world.W * z]) continue;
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
  const gulls = [];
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
  function spawnBirds() {
    for (let i = 0; i < 14; i++) {
      const g = makeGull(); scene.add(g);
      gulls.push({ g, cx: rr(40, 150), cz: rr(40, 190), R: rr(18, 55), h: rr(40, 85), sp: rr(0.18, 0.4) * (Math.random() < 0.5 ? 1 : -1), ph: rr(0, 6.28), flap: rr(6, 9) });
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
  }

  /* ================= flags (Austrian red-white-red) ================= */
  const flagMeshes = [];
  function spawnFlags() {
    const c = document.createElement('canvas'); c.width = 54; c.height = 36;
    const x = c.getContext('2d');
    x.fillStyle = '#c8102e'; x.fillRect(0, 0, 54, 36);
    x.fillStyle = '#ffffff'; x.fillRect(0, 12, 54, 12);
    const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    for (const f of world.flags) {
      const geo = new THREE.PlaneGeometry(4.2, 2.8, 11, 6); geo.translate(2.1, -1.4, 0);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
      mesh.position.set(f[0] + 0.5, f[1] + 0.6, f[2]); mesh.castShadow = true; scene.add(mesh);
      flagMeshes.push({ mesh, base: Float32Array.from(geo.attributes.position.array), ph: Math.random() * 6 });
    }
  }
  function updateFlags(time) {
    for (const f of flagMeshes) {
      const p = f.mesh.geometry.attributes.position, a = p.array;
      for (let i = 0; i < p.count; i++) {
        const x = f.base[i * 3], y = f.base[i * 3 + 1], k = x / 4.2;
        a[i * 3 + 2] = Math.sin(x * 1.5 - time * 5 + f.ph) * 0.32 * k + Math.sin(y * 2 - time * 3) * 0.05 * k;
        a[i * 3 + 1] = y - Math.sin(x * 1.1 - time * 4 + f.ph) * 0.06 * k;
      }
      p.needsUpdate = true; f.mesh.geometry.computeVertexNormals();
    }
  }

  /* ================= windmills ================= */
  const mills = [];
  function spawnWindmills() {
    for (const m of world.windmills) {
      const hub = new THREE.Group(); hub.position.set(m.hubX, m.hubY, m.hubZ);
      const rot = new THREE.Group(); hub.add(rot);
      for (let k = 0; k < 4; k++) {
        const arm = new THREE.Group(); arm.rotation.x = k * Math.PI / 2; rot.add(arm);
        bx(arm, 0.22, 9.4, 0.22, 0x6b4a2a, 0, 4.7, 0);
        bx(arm, 0.08, 7.0, 1.5, 0xf6f2e6, -0.06, 5.4, 0.85);
        for (let j = 1; j <= 4; j++) bx(arm, 0.1, 0.1, 1.6, 0x6b4a2a, -0.06, 1.2 + j * 1.5, 0.85);
      }
      bx(hub, 0.7, 0.7, 0.7, 0x4a3320, 0, 0, 0);
      scene.add(hub); mills.push({ rot, ph: Math.random() * 6 });
    }
  }
  function updateMills(t) { for (const m of mills) m.rot.rotation.x = t * 0.6 + m.ph; }

  /* ================= swans gliding on the lake ================= */
  const swans = [];
  function makeSwan() {
    const g = new THREE.Group(), w = 0xf6f6f4, bk = 0xe8a020, dk = 0x1a1a1a;
    bx(g, 0.5, 0.34, 0.9, w, 0, 0.17, 0, false);              // body
    bx(g, 0.56, 0.2, 0.5, w, 0, 0.34, -0.1, false);           // raised wings
    const neck = new THREE.Group(); neck.position.set(0, 0.3, 0.42); g.add(neck);
    bx(neck, 0.14, 0.5, 0.14, w, 0, 0.25, 0, false);          // neck
    bx(neck, 0.16, 0.16, 0.2, w, 0, 0.52, 0.06, false);       // head
    bx(neck, 0.08, 0.06, 0.14, bk, 0, 0.5, 0.2, false);       // beak
    bx(neck, 0.05, 0.05, 0.02, dk, 0.05, 0.56, 0.1, false); bx(neck, 0.05, 0.05, 0.02, dk, -0.05, 0.56, 0.1, false);
    const root = new THREE.Group(); root.add(g);
    return { root, inner: g, neck };
  }
  function spawnSwans() {
    const sh = (z) => world.XC(z);
    for (let n = 0; n < 7; n++) {
      const s = makeSwan(); scene.add(s.root);
      const cz = rr(40, world.D - 40), cx = sh(cz) - rr(10, 34);
      Object.assign(s, { cx, cz, R: rr(5, 14), sp: rr(0.1, 0.22) * (Math.random() < 0.5 ? 1 : -1), ph: rr(0, 6.28) });
      swans.push(s);
    }
  }
  function updateSwans(dt, time) {
    for (const s of swans) {
      const a = s.ph + time * s.sp;
      const x = s.cx + Math.cos(a) * s.R, z = s.cz + Math.sin(a) * s.R * 0.6;
      s.root.position.set(x, VW.WATER_Y - 0.12 + Math.sin(time * 1.2 + s.ph) * 0.03, z);
      s.root.rotation.y = Math.atan2(-Math.sin(a) * 0.6 * Math.sign(s.sp), Math.cos(a) * Math.sign(s.sp)) + Math.PI;
      s.neck.rotation.x = Math.sin(time * 0.6 + s.ph) * 0.12 - 0.05;
    }
  }

  /* ================= cats on the rooftops ================= */
  const cats = [];
  function makeCat(c) {
    const g = new THREE.Group();
    bx(g, 0.22, 0.2, 0.46, c, 0, 0.2, 0, false);
    bx(g, 0.2, 0.19, 0.19, c, 0, 0.34, 0.26, false);
    bx(g, 0.05, 0.08, 0.04, c, 0.07, 0.47, 0.26, false); bx(g, 0.05, 0.08, 0.04, c, -0.07, 0.47, 0.26, false);
    bx(g, 0.04, 0.04, 0.02, 0x66cc55, 0.05, 0.36, 0.36, false); bx(g, 0.04, 0.04, 0.02, 0x66cc55, -0.05, 0.36, 0.36, false);
    const tail = new THREE.Group(); tail.position.set(0, 0.2, -0.24); g.add(tail);
    bx(tail, 0.06, 0.06, 0.4, c, 0, 0, -0.2, false);
    return { g, tail };
  }
  function spawnCats() {
    const cols = [0xe0883a, 0x6a6a70, 0x1c1c20, 0xf0ede6, 0xb8a080, 0xcfa070];
    let n = 0, tries = 0;
    while (n < 12 && tries++ < 8000) {
      const x = Math.floor(rr(100, world.W - 6)), z = Math.floor(rr(30, world.D - 30)), i = x + world.W * z;
      if (!world.town[i]) continue;
      const tb = world.topB[i], y = world.topH[i];
      if ((tb !== B.COBBLE && tb !== B.GRASS) || y < 16) continue;
      const c = makeCat(pickOf(cols));
      c.g.position.set(x + 0.5, y, z + 0.5); c.g.rotation.y = Math.random() * 6.28; c.ph = Math.random() * 6;
      scene.add(c.g); cats.push(c); n++;
    }
  }
  function updateCats(time) { for (const c of cats) c.tail.rotation.y = Math.sin(time * 1.6 + c.ph) * 0.55; }

  function spawnProps() { spawnFlags(); spawnSwans(); spawnCats(); }
  function updateProps(dt, time) { updateFlags(time); updateSwans(dt, time); updateCats(time); }

  /* ================= external glTF ================= */
  const glb = { pivot: null, mixer: null, base: 1 };
  function clearGLB() {
    if (glb.pivot) { scene.remove(glb.pivot); glb.pivot.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); glb.pivot = null; glb.mixer = null; }
  }
  function loadGLB(url) {
    return new Promise((resolve, reject) => {
      if (!THREE.GLTFLoader) return reject(new Error('GLTFLoader 未加载'));
      new THREE.GLTFLoader().load(url, (gltf) => {
        clearGLB();
        const obj = gltf.scene;
        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new V3()), ctr = box.getCenter(new V3());
        const s = 40 / (Math.max(size.x, size.y, size.z) || 1);
        obj.scale.setScalar(s); obj.position.set(-ctr.x * s, -box.min.y * s, -ctr.z * s);
        const pivot = new THREE.Group(); pivot.add(obj);
        const fwd = new V3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        const cam = camera.position;
        pivot.position.set(cam.x + fwd.x * 50, world.BASE, cam.z + fwd.z * 50);
        obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
        scene.add(pivot); glb.pivot = pivot; glb.base = 1; pivot.scale.setScalar(parseFloat($('glbScale').value) || 1);
        if (gltf.animations && gltf.animations.length) { glb.mixer = new THREE.AnimationMixer(obj); gltf.animations.forEach((a) => glb.mixer.clipAction(a).play()); }
        resolve();
      }, undefined, (e) => reject(e && e.message ? e : new Error('无法解析模型（需要 .glb，且服务器需允许跨域）')));
    });
  }

  /* ================= landmarks / teleports ================= */
  function look(fx, fy, fz, tx, ty, tz) { const dx = tx - fx, dy = ty - fy, dz = tz - fz; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }
  let TELE = [];
  function buildTele() {
    const P0 = world.BASE, lm = (id) => world.landmarks.find((l) => l.id === id);
    const ch = lm('church'), mk = lm('markt'), h = world.harbour, mz = Math.floor(world.D / 2);
    const sh = (z) => Math.round(world.XC(z));
    TELE = [
      { name: '湖畔教堂', en: 'Lakeside Church', mode: 'walk', p: [ch.x + 8, P0, ch.z + 10], t: [ch.x, P0 + 14, ch.z] },
      { name: '集市广场', en: 'Marktplatz', mode: 'walk', p: [mk.x - 6, P0, mk.z], t: [mk.x, P0 + 4, mk.z] },
      { name: '湖畔码头', en: 'Lakefront Dock', mode: 'walk', p: [h.pierX0 + 12, world.QUAY, h.pierZ + 0.5], t: [h.pierX0 - 10, world.WATER_Y + 3, h.pierZ] },
      { name: '湖滨步道', en: 'Lakeside Promenade', mode: 'walk', p: [sh(mz) + 4, P0, mz], t: [sh(mz) - 30, world.WATER_Y + 2, mz] },
      { name: '山间观景', en: 'Mountain Overlook', mode: 'fly', p: [sh(mz) + 70, 58, mz], t: [sh(mz) - 20, world.WATER_Y, mz] },
      { name: '俯瞰全村', en: 'Village from the Lake', mode: 'fly', p: [sh(mz) - 60, 42, mz], t: [sh(mz) + 20, P0 + 6, mz] },
      { name: '达赫施泰因峰', en: 'Dachstein Peaks', mode: 'fly', p: [world.W - 40, 96, mz], t: [world.W - 80, 70, mz] },
      { name: '游湖', en: 'Lake Cruise', mode: 'boat' }
    ];
  }

  const TOUR = (function () {
    // orbit from over the lake looking back at the village + peaks
    const mz = 112, sx = 100;
    return {
      cam: [[sx - 54, 40, 40], [sx - 60, 36, 90], [sx - 56, 34, 140], [sx - 46, 32, 186], [sx - 8, 30, 196], [sx - 20, 46, 150], [sx - 30, 52, 96], [sx - 24, 44, 50]],
      tgt: [[sx + 30, 30, 50], [sx + 36, 28, 96], [sx + 34, 30, 140], [sx + 30, 28, 180], [sx + 40, 34, 170], [sx + 50, 44, 130], [sx + 48, 48, 96], [sx + 40, 36, 60]],
      dur: 175
    };
  })();
  let tourCam = null, tourTgt = null;
  function initTour() {
    tourCam = new THREE.CatmullRomCurve3(TOUR.cam.map((p) => new V3(p[0], p[1], p[2])), true, 'centripetal');
    tourTgt = new THREE.CatmullRomCurve3(TOUR.tgt.map((p) => new V3(p[0], p[1], p[2])), true, 'centripetal');
  }

  /* ================= modes ================= */
  const MODE_LABEL = { tour: '导览模式 · 点击或按任意键开始探索', walk: '步行模式', fly: '飞行模式', boat: '游船 · 湖上' };
  let rideIdx = 0, ridePrevHeading = 0;
  function setMode(m, keepPos) {
    const prev = S.mode;
    if (!keepPos && (m === 'walk' || m === 'fly') && (prev === 'tour' || prev === 'boat')) {
      player.pos.set(camera.position.x, camera.position.y - 1.62, camera.position.z);
      player.vel.set(0, 0, 0);
    }
    S.mode = m;
    player.fly = m === 'fly';
    if (m === 'boat') {
      const b = rideBoats[rideIdx % rideBoats.length];
      ridePrevHeading = b.heading; player.yaw = b.heading; player.pitch = -0.05;
    }
    $('modeLabel').textContent = MODE_LABEL[m];
    $('crosshair').style.display = (m === 'walk' || m === 'fly') ? 'block' : 'none';
    $('held').style.display = (m === 'walk' || m === 'fly') ? 'flex' : 'none';
    updateHotbar(); updateHint();
    if (m === 'tour') exitLock();
  }
  function teleport(t) {
    if (t.mode === 'boat') { setMode('boat'); return; }
    const f = look(t.p[0], t.p[1] + 1.62, t.p[2], t.t[0], t.t[1], t.t[2]);
    player.yaw = f.yaw; player.pitch = f.pitch;
    let y = t.p[1];
    if (t.mode === 'walk') y = groundY(t.p[0], t.p[2], Math.floor(t.p[1] + 6));
    player.pos.set(t.p[0], y + 0.01, t.p[2]); player.vel.set(0, 0, 0);
    setMode(t.mode, true);
    if (!isTouch) requestLock();
  }

  /* ================= input ================= */
  function requestLock() { if (!isTouch && canvas.requestPointerLock && !document.pointerLockElement) { try { canvas.requestPointerLock(); } catch (e) { /* ignore */ } } }
  function exitLock() { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); }
  document.addEventListener('pointerlockchange', () => {
    S.locked = document.pointerLockElement === canvas;
    $('lockHint').style.display = (!S.locked && !isTouch && (S.mode === 'walk' || S.mode === 'fly' || S.mode === 'boat')) ? 'block' : 'none';
  });
  const inField = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  window.addEventListener('keydown', (e) => {
    if (inField(e)) return;
    keys[e.code] = true;
    if (S.mode === 'tour' && !e.metaKey && !e.ctrlKey && !/^(F\d+|Tab|Escape|Digit\d|KeyT|KeyY|KeyM|KeyH)$/.test(e.code)) { setMode('fly'); requestLock(); }
    if (e.code === 'Space') {
      e.preventDefault();
      const now = performance.now();
      if (now - player.lastSpace < 300 && (S.mode === 'walk' || S.mode === 'fly')) setMode(S.mode === 'fly' ? 'walk' : 'fly');
      player.lastSpace = now;
    }
    if (e.code === 'KeyF' && (S.mode === 'walk' || S.mode === 'fly')) setMode(S.mode === 'fly' ? 'walk' : 'fly');
    if (e.code === 'KeyR') tryInteract(true);
    if (e.code === 'KeyT') cycleTime();
    if (e.code === 'KeyY') toggleAuto();
    if (e.code === 'KeyH') $('hint').classList.toggle('hide');
    if (e.code === 'KeyM') HallstattModels.toggle();
    if (e.code === 'KeyQ') cycleHeld(-1);
    if (e.code === 'KeyE') cycleHeld(1);
    if (S.mode === 'boat') {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') nextRide(-1);
      if (e.code === 'KeyD' || e.code === 'ArrowRight') nextRide(1);
    }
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
    if (e.button === 0) breakBlock(); else if (e.button === 2) placeBlock(); else if (e.button === 1) pickBlock();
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
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } if (t.identifier === lid) { lid = null; if (performance.now() - lt0 < 220 && Math.hypot(t.clientX - ltx, t.clientY - lty) < 8 && (S.mode === 'walk' || S.mode === 'fly')) breakBlock(); } } };
    window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
    canvas.addEventListener('touchstart', (e) => {
      $('lmMenu').style.display = 'none';
      if (S.mode === 'tour') { setMode('walk'); return; }
      const t = e.changedTouches[0]; if (lid === null) { lid = t.identifier; lx = ltx = t.clientX; ly = lty = t.clientY; lt0 = performance.now(); }
    }, { passive: true });
    const hold = (el, key) => { el.addEventListener('touchstart', (e) => { e.preventDefault(); touchBtn[key] = true; }, { passive: false }); el.addEventListener('touchend', () => { touchBtn[key] = false; }); el.addEventListener('touchcancel', () => { touchBtn[key] = false; }); };
    hold($('tJump'), 'jump'); hold($('tDown'), 'down');
    $('tAct').addEventListener('touchstart', (e) => { e.preventDefault(); tryInteract(true); }, { passive: false });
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
    if (p.pos.y < -20) { p.pos.set(150.5, 46, 100.5); p.vel.set(0, 0, 0); }
    p.pos.x = clamp(p.pos.x, -600, 800); p.pos.z = clamp(p.pos.z, -600, 800);
  }

  /* ================= block interaction ================= */
  const HELD = [];
  function buildHeld() {
    const P = world.pal;
    HELD.push(
      { n: '米黄墙', id: B.PLASTER, c: P(0.92, 0.88, 0.78) }, { n: '赭黄墙', id: B.PLASTER, c: P(0.86, 0.78, 0.6) },
      { n: '暖绿墙', id: B.PLASTER, c: P(0.72, 0.78, 0.72) }, { n: '石砌', id: B.STONE, c: world.pal(0.72, 0.70, 0.66) },
      { n: '陶土瓦', id: B.TILE_R, c: P(0.44, 0.27, 0.22) }, { n: '木板', id: B.WOOD, c: P(0.5, 0.35, 0.2) },
      { n: '木百叶窗', id: B.SHUTTER, c: P(0.2, 0.34, 0.26) }, { n: '窗（夜亮灯）', id: B.GLASS, c: 0 },
      { n: '木栏杆', id: B.FENCE, c: P(0.78, 0.62, 0.42) }, { n: '松针', id: B.PINE, c: P(0.18, 0.38, 0.24) },
      { n: '积雪', id: B.SNOW, c: P(0.96, 0.97, 0.99) }, { n: '花箱', id: B.FLOWER, c: 0 },
      { n: '灯笼', id: B.LAMP, c: 0 }
    );
    updateHeld();
  }
  const SWATCH = ['#ece8dc', '#e0a85c', '#eb9e85', '#cc6b4d', '#c75c38', '#b3804d', '#33734d', '#f2d27a', '#e8bd3a', '#66b89a', '#e58a80', '#ffe9a0'];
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
  /* ================= doors & things you can use ================= */
  let actx = null;
  function sfx(kind) {   // tiny synthesized sounds: no audio files to load
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = kind === 'door' ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(kind === 'door' ? 150 : 520, t);
      o.frequency.exponentialRampToValueAtTime(kind === 'door' ? 85 : 390, t + 0.28);
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.32);
    } catch (e) { /* no audio, fine */ }
  }
  function toggleDoor(d) {
    d.open = !d.open;
    d.cells.forEach((c) => {
      world.set(c[0], c[1], c[2], d.open ? 0 : B.DOOR, d.open ? 0 : d.col);
      markDirty(c[0], c[2]);
    });
    sfx('door'); toast(d.open ? '门开了' : '门关上了');
  }
  function useThing(o) {
    if (o.type === 'door') return toggleDoor(o.door);
    if (o.type === 'bed') { S.time = 7; $('timeSlider').value = S.time; sfx('soft'); return toast('睡了一觉,清晨的阳光照进窗户'); }
    sfx('soft'); toast(o.text || o.label);
  }
  function nearestThing() {   // standing in or beside a doorway still finds it (open doors are air)
    const p = player.pos; let best = null, bd = 3.2;
    const ex = p.x, ey = p.y + 1.0, ez = p.z;
    for (const d of world.doors) { const dd = Math.hypot(d.x - ex, d.y - ey, d.z - ez); if (dd < bd) { bd = dd; best = { type: 'door', door: d, label: d.open ? '关门' : '开门' }; } }
    for (const o of world.interList) { const dd = Math.hypot(o.x - ex, o.y - ey, o.z - ez); if (dd < Math.min(bd, 2.6)) { bd = dd; best = o; } }
    return best;
  }
  function aimedThing() {
    if (!target || !world.inter) return null;
    const o = world.inter.get(world.idx(target.x, target.y, target.z));
    return o ? (o.type === 'door' ? { type: 'door', door: o.door, label: o.door.open ? '关门' : '开门' } : o) : null;
  }
  function tryInteract(fromKey) {
    if (S.mode !== 'walk' && S.mode !== 'fly') return false;
    const o = aimedThing() || (fromKey ? nearestThing() : null);
    if (!o) return false;
    useThing(o); return true;
  }
  function updatePrompt() {
    const el = $('prompt'); if (!el) return;
    const o = (S.mode === 'walk' || S.mode === 'fly') ? (aimedThing() || nearestThing()) : null;
    if (o) { el.textContent = (isTouch ? '点「互动」· ' : 'R / 点击 · ') + o.label; el.style.display = 'block'; } else el.style.display = 'none';
  }
  function breakBlock() {
    if (tryInteract(false)) return;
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

  /* ================= boat ride ================= */
  function nextRide(d) { rideIdx = (rideIdx + d + rideBoats.length) % rideBoats.length; const b = rideBoats[rideIdx]; ridePrevHeading = b.heading; player.yaw = b.heading; toast('游船 ' + (rideIdx + 1) + '/' + rideBoats.length); }

  /* ================= HUD ================= */
  let toastT = 0;
  function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }

  const SLOTS = [
    { ic: '🎥', tip: '导览', act: () => setMode('tour') },
    { ic: '🚶', tip: '步行', act: () => { setMode('walk'); requestLock(); } },
    { ic: '🕊️', tip: '飞行', act: () => { setMode('fly'); requestLock(); } },
    { ic: '🛶', tip: '游船', act: () => { setMode('boat'); requestLock(); } },
    { ic: '📍', tip: '地标传送', act: () => toggleLmMenu() },
    { ic: '🌅', tip: '切换时间 (T)', act: () => cycleTime() },
    { ic: '⏱️', tip: '昼夜循环 (Y)', act: () => toggleAuto() },
    { ic: '◐', tip: '阴影', act: () => toggleShadows() },
    { ic: '🌐', tip: '3D 模型库 (M)', act: () => HallstattModels.toggle() }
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
    const modeIdx = { tour: 0, walk: 1, fly: 2, boat: 3 }[S.mode];
    SLOTS.forEach((s, i) => {
      const el = $('slot' + i); if (!el) return;
      el.classList.toggle('on', i === modeIdx || (i === 6 && S.auto) || (i === 7 && S.shadows));
      el.classList.toggle('off', (i === 6 && !S.auto) || (i === 7 && !S.shadows));
    });
  }
  function updateHint() {
    const h = {
      tour: '点击画面 / 任意键：进入探索<br>1-9：功能栏 · T：时间 · M：模型库',
      walk: 'WASD 移动 · 空格 跳 · Shift 冲刺<br>点击门 / R：开门、坐下用东西 · 床上睡觉<br>左键 拆方块 · 右键 放方块 · Q/E 换方块<br>F：飞行 · 水里按空格上岸',
      fly: 'WASD 飞行 · 空格 上升 · C/Shift 下降<br>Ctrl 加速 · 左键拆 · 右键放 · F 落地',
      boat: 'A / D：换一条游船<br>鼠标：环顾四周 · 1-4：切换模式'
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
      if (h <= world.WATER_Y || b === B.WATER) {
        const d = Math.max(0, world.WATER_Y - h);
        r = 34 - d; g = 92 - d * 1.2; bl = 96 - d; // teal-green alpine lake, darker where deeper
      } else {
        const sh = 0.6 + Math.min(h, 60) / 60 * 0.55 - (world.topH[Math.min(W - 1, i + 1) + W * Math.min(D - 1, z + 1)] > h ? 0.12 : 0);
        r = pc[0] * 255 * sh; g = pc[1] * 255 * sh; bl = pc[2] * 255 * sh;
        if (b === B.TILE_R) { r = 150 * sh; g = 78 * sh; bl = 62 * sh; }       // roofs
        else if (b === B.COBBLE) { r = 150; g = 144; bl = 134; }               // streets
        else if (b === B.SNOW) { r = 240; g = 244; bl = 250; }                 // snow caps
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
    rideBoats.forEach((b) => { mmx.fillStyle = '#ffd34a'; mmx.fillRect(Math.floor(b.pos.x) - 1, Math.floor(b.pos.z) - 1, 2, 2); });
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
    if (S.mode === 'tour' || S.mode === 'boat') player.pitch = -0.25;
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
    if (window.MinestOiaEditor && window.MinestOiaEditor.frame()) return;   /* My World 71: the editing camera */
    if (S.mode === 'tour') {
      S.tourT = (S.tourT + dt / TOUR.dur) % 1;
      tourCam.getPointAt(S.tourT, _tc); tourTgt.getPointAt(S.tourT, _tt);
      camera.position.copy(_tc); camera.lookAt(_tt);
      const d = new V3().subVectors(_tt, _tc);
      player.yaw = Math.atan2(-d.x, -d.z); player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      player.pos.set(_tt.x, _tt.y, _tt.z);
      camera.fov = 66;
    } else if (S.mode === 'boat') {
      const b = rideBoats[rideIdx % rideBoats.length];
      player.yaw += wrapAngle(b.heading - ridePrevHeading); ridePrevHeading = b.heading;
      const s = Math.sin(b.heading), c = Math.cos(b.heading);
      const lx = 0.0, ly = 1.45 + Math.sin(S.elapsed * 1.6 + b.phase) * 0.03, lz = 0.7;
      camera.position.set(b.pos.x + lx * c + lz * s, b.pos.y + ly + 0.15, b.pos.z - lx * s + lz * c);
      camera.rotation.set(player.pitch, player.yaw, 0);
      player.pos.set(camera.position.x, camera.position.y - 1.62, camera.position.z);
      camera.fov = 74;
    } else {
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
  /* Hallstatt mountains (visual v2.1): layered rings of shaded limestone ridges beyond the map, one mesh + one mist band.
     Heights from ridged noise in JS; colour, light and aerial perspective in the shader (forest -> limestone -> snow,
     warm sun side / cool sky-lit shade, distance haze toward blue-grey, lake mist at the foot of the walls). */
  function v2RidgeTick() {   // called from updateSky: the ridge follows the same light and haze as the voxel world
    const u = v2RU;
    u.uSunDir.value.copy(lightDir); u.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity);
    u.uSkyC.value.copy(hemi.color).multiplyScalar(hemi.intensity); u.uGndC.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity);
    u.uFogC.value.copy(scene.fog.color); u.uFogD.value = scene.fog.density;
    u.uAerC.value.copy(scene.fog.color).lerp(cTop, 0.6);   // distant ridges go blue-grey
    u.uHazeC.value.copy(V2U.uV2SunFog.value);
    u.uMistC.value.copy(scene.fog.color).lerp(v2C.setRGB(1, 1, 1).multiplyScalar(lerp(0.08, 0.9, dayF)), 0.35).lerp(V2U.uV2SunFog.value, 0.2);
    u.uTime.value = S.elapsed;
    const w = waterMat.uniforms;   // mountain colours for the lake mirror
    w.uRefL.value.copy(sun.color).multiplyScalar(sun.intensity * 0.42 * Math.max(0, lightDir.y + 0.3)).add(v2D.copy(hemi.color).multiplyScalar(hemi.intensity * 0.8));
    w.uRefF.value.setRGB(0.018, 0.046, 0.026).multiply(w.uRefL.value); w.uRefR.value.setRGB(0.12, 0.13, 0.155).multiply(w.uRefL.value);
    w.uAerC.value.copy(u.uAerC.value); w.uMistC.value.copy(u.uMistC.value);
  }
  function v2Ridge(o) {
    const cx = world.W / 2, cz = world.D / 2, WY = VW.WATER_Y;
    const hs = (i, s) => { const a = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return a - Math.floor(a); };
    const n1 = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hs(i, s), hs(i + 1, s), u); };
    const n2 = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
      return lerp(lerp(hs(i + j * 57, s), hs(i + 1 + j * 57, s), u), lerp(hs(i + (j + 1) * 57, s), hs(i + 1 + (j + 1) * 57, s), u), v); };
    const rid = (x, z, s) => { let v = 0, a = 0.5, f = 1; for (let k = 0; k < 4; k++) { const r = 1 - Math.abs(n2(x * f, z * f, s + k) * 2 - 1); v += a * r * r; a *= 0.5; f *= 2.1; } return v; };
    const P = [], L = [], I = [];
    o.layers.forEach((ly, li) => {
      const NA = ly.na, NR = ly.nr, base = P.length / 3;
      for (let j = 0; j <= NA; j++) {
        const a = (j % NA) / NA * Math.PI * 2, s = j / NA * ly.f;
        // crest height along the ring: a few dominant summits + ridged detail
        let H = 0.5 * n1(s, o.seed + li) + 0.3 * n1(s * 2.3 + 7, o.seed + li) + 0.2 * (1 - Math.abs(n1(s * 5.1 + 3, o.seed + li) * 2 - 1));
        H = ly.h * (0.35 + 0.85 * Math.pow(H, 1.5));
        const rr = ly.r * (1 + 0.08 * (n1(s * 0.6 + 11, o.seed + li) - 0.5));
        for (let k = 0; k <= NR; k++) {
          const u = k / NR, r = rr + lerp(-ly.w * 0.45, ly.w, u), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
          // cross profile: steep concave wall from the water up to the crest at u = 0.42, then a slower fall behind
          const up = u < 0.42 ? Math.pow(u / 0.42, 1.7) : 1 - 0.45 * Math.pow((u - 0.42) / 0.58, 1.3);
          const gul = rid(x / ly.g, z / ly.g, 3 + li);   // gullies and buttresses on the face
          let y = WY - 7 + up * H * (0.72 + 0.5 * gul * smooth(0.08, 0.3, u));
          if (k === 0) y = WY - 8;
          P.push(x, y, z); L.push(li);
          if (j < NA && k < NR) { const q = base + j * (NR + 1) + k, q2 = q + NR + 1; I.push(q, q2, q + 1, q + 1, q2, q2 + 1); }
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 1));
    g.setIndex(I); g.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({
      uniforms: v2RU, fog: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float aL; varying vec3 vW; varying vec3 vN; varying float vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vL = aL; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uSunDir; uniform vec3 uSunC; uniform vec3 uSkyC; uniform vec3 uGndC; uniform vec3 uFogC; uniform vec3 uAerC; uniform vec3 uHazeC; uniform vec3 uMistC; uniform vec3 uV2Sun;\n' +
        'uniform float uFogD; uniform float uWY; uniform float uTime; varying vec3 vW; varying vec3 vN; varying float vL;\n' + V2GL_NOISE +
        'void main(){\n' +
        ' vec3 N = normalize(vN); if (N.y < 0.0) N = -N;\n' +
        ' float y = vW.y - uWY; vec2 p = vW.xz;\n' +
        ' float n = vn(p * 0.03) * 0.6 + vn(p * 0.09 + 3.1) * 0.4, n2 = vn(p * 0.35 + 7.0), n3 = vn(vec2(p.x + p.y, y) * 0.6);\n' +
        ' float sc = 1.0 + vL * 0.35;\n' +   // farther layers are taller: scale the zones with them
        ' float slope = 1.0 - N.y;\n' +
        ' float treeY = (62.0 + (n - 0.5) * 34.0) * sc;\n' +
        ' float fF = 1.0 - smoothstep(treeY - 8.0, treeY + 8.0, y + slope * 28.0 * sc - n2 * 12.0);\n' +
        ' vec3 forest = vec3(0.018, 0.046, 0.026) * (0.65 + 0.7 * n2);\n' +
        ' vec3 rock = vec3(0.12, 0.13, 0.155) * (0.7 + 0.45 * n2 + 0.25 * n3);\n' +
        ' float band = smoothstep(0.55, 0.95, sin(y * 0.42 / sc + n * 7.0) * 0.5 + 0.5); rock *= 1.0 - band * 0.45;\n' +
        ' rock = mix(rock, vec3(0.07, 0.08, 0.07), smoothstep(0.75, 0.95, n3) * 0.5);\n' +
        ' vec3 col = mix(rock, forest, fF);\n' +
        ' float snowY = (96.0 + (n - 0.5) * 50.0) * sc;\n' +
        ' float fS = smoothstep(snowY - 6.0, snowY + 6.0, y + n2 * 14.0) * smoothstep(0.38, 0.62, N.y + (n2 - 0.5) * 0.35);\n' +
        ' col = mix(col, vec3(0.78, 0.81, 0.86), fS);\n' +
        ' float dif = max(dot(N, uSunDir), 0.0);\n' +
        ' vec3 amb = mix(uGndC, uSkyC, N.y * 0.5 + 0.5) * mix(0.55, 1.0, smoothstep(0.0, 70.0, y));\n' +
        ' vec3 c = col * (uSunC * dif * (0.6 + 0.4 * smoothstep(0.0, 40.0, y)) + amb);\n' +
        ' vec3 rel = vW - cameraPosition; float d = length(rel); vec3 dn = rel / d;\n' +
        ' float f = 1.0 - exp(-d * uFogD * 0.62); f = f * f * (3.0 - 2.0 * f) * 0.92;\n' +
        ' vec3 aer = mix(uAerC, uHazeC, pow(max(dot(dn, uV2Sun), 0.0), 5.0) * 0.8);\n' +
        ' c = mix(c, aer, clamp(f, 0.0, 1.0));\n' +
        ' float m = exp(-max(y, 0.0) / (10.0 + 6.0 * vL)) * (0.62 + 0.38 * vn(vec2(atan(rel.z, rel.x) * 40.0 + uTime * 0.03, y * 0.08)));\n' +
        ' c = mix(c, uMistC, clamp(m, 0.0, 0.95));\n' +
        ' gl_FragColor = vec4(c, 1.0);\n' +
        '#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -2; scene.add(m);
    // soft mist band where the walls meet the lake: an open cylinder just outside the map, alpha from height + drifting noise
    const cyl = new THREE.CylinderGeometry(o.mistR, o.mistR, 30, 128, 1, true);
    const mm = new THREE.ShaderMaterial({
      uniforms: v2RU, fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uMistC; uniform float uWY; uniform float uTime; varying vec3 vW;\n' + V2GL_NOISE +
        'void main(){ float y = vW.y - uWY; float ang = atan(vW.z - ' + (world.D / 2).toFixed(1) + ', vW.x - ' + (world.W / 2).toFixed(1) + ');\n' +
        ' float nz = vn(vec2(ang * 22.0 + uTime * 0.02, y * 0.12)) * 0.6 + vn(vec2(ang * 61.0 - uTime * 0.035, y * 0.3)) * 0.4;\n' +
        ' float a = smoothstep(0.3, 4.0, y) * (1.0 - smoothstep(4.0, 24.0 * (0.6 + 0.8 * nz), y)) * (0.35 + 0.65 * nz) * 0.75;\n' +
        ' vec3 c = uMistC; gl_FragColor = vec4(c, a);\n' +
        '#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    });
    const mist = new THREE.Mesh(cyl, mm); mist.position.set(world.W / 2, VW.WATER_Y + 14, world.D / 2); mist.renderOrder = 4; mist.frustumCulled = false; scene.add(mist);
  }
  function v2Depth() {   // water depth from the height map: shallows turn turquoise, foam at the shore
    const W = world.W, D = world.D, d = new Uint8Array(W * D * 4);
    for (let i = 0; i < W * D; i++) { const v = Math.max(0, Math.min(255, Math.round((VW.WATER_Y - world.topH[i]) / 16 * 255))); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, W, D, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const u = waterMat.uniforms; u.uDepth.value = t; u.uMap.value.set(0, 0, W, D); u.uHasDepth.value = 1;
    if (V2.post) {   // desktop: top colour (sRGB) + height of every column, for the mirrored village and slopes
      const hmD = new Uint8Array(W * D * 4);
      for (let i = 0; i < W * D; i++) { const pc = world.palette[world.topC[i]] || [1, 1, 1], tb = world.topB[i];
        const k = tb === B.PINE ? 0.8 : tb === B.TILE_R ? 0.85 : 1;
        hmD[i * 4] = Math.round(Math.min(1, pc[0] * k) * 255); hmD[i * 4 + 1] = Math.round(Math.min(1, pc[1] * k) * 255); hmD[i * 4 + 2] = Math.round(Math.min(1, pc[2] * k) * 255);
        hmD[i * 4 + 3] = Math.min(255, Math.round(world.topH[i] / 128 * 255)); }
      const ht = new THREE.DataTexture(hmD, W, D, THREE.RGBAFormat); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
      u.uHM.value = ht; u.uHasHM.value = 1;
    }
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
    if (document.hidden || window.__voxelPaused) { last = now; return; }   /* 71 perf: no work while the page is hidden or the overlay is closed */
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    S.elapsed += dt;
    if (S.auto) S.time = (S.time + dt * 0.12) % 24;
    updateCamera(dt);
    updateSky(camera.position);
    waterMat.uniforms.uTime.value = S.elapsed;
    waterMesh.position.x = Math.round(camera.position.x); waterMesh.position.z = Math.round(camera.position.z);
    farFloor.position.x = waterMesh.position.x; farFloor.position.z = waterMesh.position.z;
    updateBoats(dt, S.elapsed); updateNPCs(dt, S.elapsed); updateBirds(dt, S.elapsed); updateFlags(S.elapsed);
    if (glb.mixer) glb.mixer.update(dt);
    updateTarget();
    updateShadow();
    S.lampT -= dt; if (S.lampT <= 0) { S.lampT = 0.35; updateLamps(); }
    // rebuild edited chunks (max 2 per frame)
    if (dirty.size) { let n = 0; for (const i of dirty) { meshChunk(i % CX, Math.floor(i / CX)); dirty.delete(i); if (++n >= 2) break; } }
    $('uw').style.display = camera.position.y < VW.WATER_Y - 0.05 ? 'block' : 'none';
    S.hudT -= dt;
    if (S.hudT <= 0) {
      S.hudT = 0.2;
      const cp = camera.position, hh = Math.floor(S.time), mmn = Math.floor((S.time - hh) * 60);
      $('clock').textContent = String(hh).padStart(2, '0') + ':' + String(mmn).padStart(2, '0');
      if (S.auto) $('timeSlider').value = S.time;
      $('coords').textContent = 'XYZ ' + cp.x.toFixed(0) + ' ' + cp.y.toFixed(0) + ' ' + cp.z.toFixed(0) + ' · ' + fps.toFixed(0) + ' fps';
      drawMinimap(); updateBanner(); updatePrompt();
    }
    fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    v2Render();
  }

  /* ================= boot ================= */
  const setLoad = (msg, p) => { $('loadMsg').textContent = msg; $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; };
  async function boot() {
    try {
      setLoad('正在堆叠阿尔卑斯群峰…', 0.04); await nextFrame();
      world = VW.create(1846);
      window.__hallstatt = window.__voxel = { controls: consoleControls, world, player, scene, camera, S, setMode, teleport, markDirty, interact: () => tryInteract(true) };   // interact: the console's 开门互动 (R here; its KeyE fallback would cycle the held block)
      setLoad('烘焙像素贴图…', 0.16); await nextFrame();
      const atlas = new THREE.CanvasTexture(HallstattTex.buildCanvas());
      atlas.magFilter = THREE.NearestFilter; atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false; atlas.encoding = THREE.sRGBEncoding;
      matWorld.map = atlas; matGlow.map = atlas; matWorld.needsUpdate = true; matGlow.needsUpdate = true;
      CX = Math.ceil(world.W / CH); CZ = Math.ceil(world.D / CH);
      const total = CX * CZ; let done = 0;
      const syncMesh = qs.get('sync') === '1';   // mesh all chunks before first paint (screenshots / deterministic boot)
      for (let cz = 0; cz < CZ; cz++) for (let cx = 0; cx < CX; cx++) {
        meshChunk(cx, cz); done++;
        if (!syncMesh && done % 3 === 0) { setLoad('搭建彩色湖畔小镇 ' + done + '/' + total, 0.2 + 0.6 * done / total); await nextFrame(); }
      }
      setLoad('放船、引天鹅、升旗…', 0.86); await nextFrame();
      // boats glide along the lake (small x), running N–S
      addRoute([[70, 30], [58, 70], [54, 110], [58, 150], [66, 190]], 'gulet', { speed: 2.2, u0: 0, a: 4, b: 4 });
      addRoute([[46, 50], [50, 96], [44, 140], [50, 184]], 'caique', { speed: 3.0, hull: 0x7a4a28, u0: 0, a: 4, b: 4 });
      addRoute([[86, 60], [82, 100], [84, 140], [88, 180]], 'caique', { speed: 3.4, hull: 0xe8e4dc, u0: 20, a: 3, b: 3 });
      addRoute([[74, 12], [66, 48], [56, 90], [56, 130], [68, 170], [74, 206]], 'ferry', { speed: 3.8, u0: 60, a: 2, b: 2 });
      addMoored();
      spawnNPCs(); makeNPCMeshes(); spawnBirds(); spawnProps();
      buildHeld(); buildMinimap(); buildTele(); initTour(); buildHotbar();
      HallstattModels.init({
        loadGLB, clearGLB, setGLBScale: (s) => { if (glb.pivot) glb.pivot.scale.setScalar(s); }, toast,
        onOpen: () => { exitLock(); }, onClose: () => { }
      });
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
    const m = qs.get('mode'); if (m && ['tour', 'walk', 'fly', 'boat'].includes(m)) S.mode = m;
    const tp = parseInt(qs.get('tp'), 10); if (!isNaN(tp) && TELE[tp]) { teleport(TELE[tp]); }
    if (qs.get('hud') === '0') $('hud').style.display = 'none';
  }
  boot();
})();
