(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, K = window.SteamRailKit, Tr = window.SteamRailTrain;
  const $ = s => document.querySelector(s), canvas = $('#view'), caption = $('#caption');
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600 || params.get('q') === 'low';
  const quality = small ? 'low' : 'high';
  const renderer = new T.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  window.SteamRailSurface.lite = small || renderer.capabilities.maxVaryings < 14;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.physicallyCorrectLights = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.1, 2400);
  scene.fog = new T.FogExp2(0xbfd0de, 0.0007);

  // sky dome with a painted gradient, like the backdrop behind a layout
  const skyU = { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sunDir: { value: new T.Vector3() }, sunCol: { value: new T.Color() }, stars: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(1500, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, low, sunDir, sunCol; uniform float stars; varying vec3 d; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = mix(mid, top, smoothstep(0.0, 0.55, y)); c = mix(low, c, smoothstep(-0.12, 0.08, y)); float s = max(dot(n, sunDir), 0.0); c += sunCol * (pow(s, 6.0) * 0.35 + pow(s, 400.0) * 3.0); vec2 g = floor(n.xz / max(0.15, n.y + 0.3) * 90.0); c += stars * step(0.9965, h(g)) * smoothstep(0.02, 0.3, y) * (0.5 + 0.5 * h(g + 3.0)); gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(sky);
  const hemi = new T.HemisphereLight(0xffffff, 0x4a4436, 0.7), sun = new T.DirectionalLight(0xffffff, 1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 125, bottom: -125, near: 10, far: 700 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
  scene.add(hemi, sun, sun.target);
  // the sky is also what polished metal, water and glass reflect
  const pmrem = new T.PMREMGenerator(renderer), envScene = new T.Scene(), envGeo = new T.SphereGeometry(50, 24, 16), envSky = new T.Mesh(envGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })); envGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(envGeo.attributes.position.count * 3), 3)); envScene.add(envSky);
  let envRT = null;
  function reflectSky(m) { const strength = m.env, old = envRT, P = envGeo.attributes.position, C = envGeo.attributes.color, top = new T.Color(m.top).convertSRGBToLinear(), mid = new T.Color(m.mid).convertSRGBToLinear(), low = new T.Color(m.low).convertSRGBToLinear(), gnd = new T.Color(0x4a4a3a).convertSRGBToLinear().multiplyScalar(m.hemi), c = new T.Color();
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 50; if (y > 0.25) c.copy(mid).lerp(top, (y - 0.25) / 0.75); else if (y > 0) c.copy(low).lerp(mid, y / 0.25); else c.copy(low).lerp(gnd, Math.min(1, -y * 4)); C.setXYZ(i, c.r, c.g, c.b); } C.needsUpdate = true; envRT = pmrem.fromScene(envScene, 0.02, 1, 200); scene.environment = envRT.texture; if (old) old.dispose(); scene.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = strength; }); }

  // the room: a dark floor and the layout's timber fascia
  const fascia = new T.Group(); scene.add(fascia);
  const oak = K.mat(0x4a2f1c, 0.55), W = R.SIZE.x, D = R.SIZE.z;
  K.box(fascia, W * 2 + 2.4, 3.4, 1.2, oak, 0, -3.3, D + 0.6); K.box(fascia, W * 2 + 2.4, 3.4, 1.2, oak, 0, -3.3, -D - 0.6); K.box(fascia, 1.2, 3.4, D * 2, oak, W + 0.6, -3.3, 0); K.box(fascia, 1.2, 3.4, D * 2, oak, -W - 0.6, -3.3, 0);
  K.box(fascia, W * 2 + 3, 0.3, 1.5, K.mat(0x2e1c10, 0.5), 0, -1.5, D + 0.75); K.box(fascia, W * 2 + 3, 0.3, 1.5, K.mat(0x2e1c10, 0.5), 0, -1.5, -D - 0.75);
  const plate = K.canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#b8923f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a10'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#2a1c08'; c.font = 'bold 19px Georgia, serif'; c.textAlign = 'center'; c.fillText('MINEST VALE, HIGHFOLD & GREAT LOOP RAILWAY', w / 2, 41); });
  K.add(fascia, new T.PlaneGeometry(28, 3.5), new T.MeshStandardMaterial({ map: plate, roughness: 0.35, metalness: 0.7 }), 0, -3.3, D + 1.21);
  const floor = new T.Mesh(new T.CircleGeometry(1100, 48), new T.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -5; floor.receiveShadow = true; scene.add(floor);

  const land = window.SteamRailBuild.buildLand(scene, quality);
  window.SteamRailBuild.buildTrack(scene, quality);
  const town = window.SteamRailTown.build(scene, quality);
  const main = R.lines[0], hill = R.lines[1];
  const trains = R.LAY.trains.map(spec => {
    const line = R.lines.find(l => l.id === spec.line), L = line.length;
    const stops = (spec.stops || []).map(st => ({ s: (line.samples[R.nearest(line, st.x, st.z).i].s + (st.ahead || 0)) % L, wait: st.wait, name: st.name, cargo: st.cargo }));
    const start = stops.length ? stops[0].s - spec.startBefore : 0;
    return Tr.makeTrain(scene, line, Object.assign({}, spec, { stops, start: ((start % L) + L) % L, dir: 1 }));
  });
  trains.forEach(Tr.place);

  // smoke and steam: one cloud of points
  const MAXP = small ? 500 : 1100, pp = new Float32Array(MAXP * 3), pa = new Float32Array(MAXP * 2), pc = new Float32Array(MAXP), parts = [];
  for (let i = 0; i < MAXP; i++) parts.push({ life: 0, max: 1, v: new T.Vector3(), p: new T.Vector3(), size: 1, grow: 1, shade: 1 });
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('aInfo', new T.BufferAttribute(pa, 2)); pg.setAttribute('aShade', new T.BufferAttribute(pc, 1));
  const smokeU = { scale: { value: 1 }, tint: { value: new T.Color(1, 1, 1) } };
  const smoke = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smokeU,
    vertexShader: 'attribute vec2 aInfo; attribute float aShade; varying float a; varying float sh; uniform float scale; void main(){ a = aInfo.y; sh = aShade; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aInfo.x * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float a; varying float sh; uniform vec3 tint; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); float m = smoothstep(0.5, 0.1, d); gl_FragColor = vec4(tint * sh * (0.82 + 0.3 * (0.5 - gl_PointCoord.y)), a * m); }' }));
  smoke.frustumCulled = false; smoke.name = 'Smoke'; scene.add(smoke);
  let pi = 0; const tmp = new T.Vector3();
  function emit(obj, local, vel, size, life, shade) { const p = parts[pi]; pi = (pi + 1) % MAXP; p.p.copy(local); obj.localToWorld(p.p); p.v.copy(vel); p.life = p.max = life; p.size = size; p.shade = shade; }
  const wind = new T.Vector3(0.5, 0, 0.25);

  // light: day, dusk, night
  const MOODS = {
    day: { label: '白天', top: 0x3f7fc4, mid: 0xa9cbe6, low: 0xdfe6e4, sun: [70, 95, 45], sunCol: 0xfff3dc, sunI: 2.6, env: 0.6, hemi: 0.75, hemiSky: 0xdfeaff, fog: 0xc4d4e0, exp: 1.0, win: 0.0, lamp: 0.15, stars: 0, smoke: 0xffffff },
    dusk: { label: '黄昏', top: 0x2a3566, mid: 0xd0795a, low: 0xf2b06a, sun: [-110, 26, 30], sunCol: 0xffa25a, sunI: 2.2, env: 0.7, hemi: 0.42, hemiSky: 0xb7a0c8, fog: 0xc98f72, exp: 1.02, win: 1.5, lamp: 1.6, stars: 0.15, smoke: 0xffd2b0 },
    night: { label: '夜晚', top: 0x04060f, mid: 0x0c1430, low: 0x1c2644, sun: [60, 80, -50], sunCol: 0x8fa8ff, sunI: 0.5, env: 0.9, hemi: 0.22, hemiSky: 0x40508a, fog: 0x0b1020, exp: 1.18, win: 2.6, lamp: 3, stars: 1, smoke: 0x7684a6 }
  };
  const order = ['day', 'dusk', 'night']; let mood = params.get('light') in MOODS ? params.get('light') : 'day';
  const townLights = []; town.lights.slice(0, small ? 6 : 14).forEach(p => { const l = new T.PointLight(0xffc46b, 0, 9, 2); l.position.set(p[0], p[1] + 0.1, p[2]); scene.add(l); townLights.push(l); });
  function setMood(id) {
    mood = id; const m = MOODS[id];
    skyU.top.value.set(m.top); skyU.mid.value.set(m.mid); skyU.low.value.set(m.low); skyU.sunCol.value.set(m.sunCol).multiplyScalar(id === 'night' ? 0.5 : 1); skyU.stars.value = m.stars;
    sun.position.set(m.sun[0] * 2.4, m.sun[1] * 2.4, m.sun[2] * 2.4); skyU.sunDir.value.copy(sun.position).normalize(); sun.color.set(m.sunCol); sun.intensity = m.sunI;
    hemi.intensity = m.hemi * 0.45; hemi.color.set(m.hemiSky); reflectSky(m); scene.fog.color.set(m.fog); renderer.toneMappingExposure = m.exp;
    town.glow.emissiveIntensity = m.win; town.lamp.emissiveIntensity = m.lamp; townLights.forEach(l => { l.intensity = id === 'day' ? 0 : id === 'dusk' ? 0.9 : 1.6; });
    trains.forEach(t => { t.lamp.intensity = id === 'day' ? 0 : id === 'dusk' ? 1.2 : 2.4; t.fire.intensity = id === 'day' ? 0 : 1.2; });
    smokeU.tint.value.set(m.smoke); land.water.material.color.set(id === 'night' ? 0x02060c : id === 'dusk' ? 0x1c2a36 : 0x1d4a55);
    $('#light').textContent = MOODS[order[(order.indexOf(id) + 1) % 3]].label;
  }
  setMood(mood);

  // camera: orbit around a target, or ride with a train
  const cam = { target: new T.Vector3(0, 1, 6), yaw: 0.0, pitch: 0.62, dist: 262, to: null, mode: 'overview' };
  let follow = 0;
  const bridgeAt = k => { const b = R.BRIDGES.find(x => x.kind === k), p = R.lines[b.line].samples[b.c]; return [p.x, p.y, p.z]; };
  const tn = hill.tunnels[1] || hill.tunnels[0], tp = hill.samples[tn ? (tn.i0 - 8 + hill.samples.length) % hill.samples.length : 0];
  const VIEWS = {
    overview: { t: [0, 1, 6], yaw: 0, pitch: 0.62, dist: 262, text: '火车博览会：九条线、九列车，机库、编组场、博物馆和陈列场都在线路之间。' },
    valley: { t: [0, 1, 2], yaw: 0, pitch: 0.62, dist: 112, text: '明谷：干线绕一周，山线在高处翻山过桥。' },
    flyover: { t: [R.LAY.flyover.x, 2.4, R.LAY.flyover.z], yaw: 0.25, pitch: 0.24, dist: 34, text: '立交桥：环线绕东头一圈爬高四米，从自己头顶跨过去。' },
    yard: { t: [-131, 2, 20], yaw: -1.2, pitch: 0.3, dist: 30, text: '西湖货场：龙门吊在这里给货车装卸。' },
    parade: { t: [34, 1.5, -38], yaw: 3.14, pitch: 0.42, dist: 30, text: '名机车陈列场：五台名车停在展台上，北原线的列车从后面开过。' },
    marshal: { t: [-40, 1.5, -40], yaw: 2.7, pitch: 0.5, dist: 44, text: '明谷编组场：五股道停满货车，旁边是煤台和水塔。' },
    roundhouse: { t: [112, 2, 48], yaw: 2.4, pitch: 0.5, dist: 40, text: '东方扇形机库：十一个库位围着转车台，机车从库门里探出头。' },
    museum: { t: [34, 2, 38], yaw: 0.3, pitch: 0.35, dist: 34, text: '铁道博物馆：铁和玻璃的拱顶大厅，南原线的货车在门前装卸。' },
    expo: { t: [71, 2, 0], yaw: 1.2, pitch: 0.45, dist: 40, text: '博览馆：玻璃穹顶下转着一台小机车，博览小火车绕馆一圈。' },
    castle: { t: [116, 4, 0], yaw: 2.2, pitch: 0.3, dist: 30, text: '东山城堡，被环线的回头弯围在中间。' },
    station: { t: [-17, 1.4, 26.5], yaw: 0.5, pitch: 0.2, dist: 22, text: '明谷站：客运快车每圈在这里停靠。' },
    truss: { t: bridgeAt('truss'), yaw: -0.55, pitch: 0.12, dist: 21, text: '干线上的钢桁架桥，跨过河口。' },
    trestle: { t: [bridgeAt('trestle')[0], 2.4, bridgeAt('trestle')[2]], yaw: 0.12, pitch: 0.12, dist: 17, text: '山线的木栈桥，高出河面五米多。' },
    tunnel: { t: [tp.x, tp.y + 1, tp.z], yaw: 1.35, pitch: 0.16, dist: 15, text: '西山隧道口：山线从这里钻进主峰。' },
    village: { t: [-18, 1, 14.5], yaw: -1.25, pitch: 0.5, dist: 24, text: '明谷村：教堂、民居和路灯。' },
    fair: { t: [-1.5, 2.2, 19.5], yaw: 0.9, pitch: 0.3, dist: 15, text: '集市：摩天轮和旋转木马一直在转。' },
    shed: { t: [47.5, 1.2, 12.5], yaw: 0.7, pitch: 0.42, dist: 19, text: '机务段：转车台对着五个车库位来回转。' },
    mine: { t: [-30, 8, -8], yaw: 0.5, pitch: 0.3, dist: 15, text: '山上的煤矿：井架的天轮在卷扬。' },
    chase: { text: '跟着列车走。拖动可以换角度。' }, cab: { text: '司机视角。' }
  };
  function setView(id) {
    const v = VIEWS[id]; if (!v) return; cam.mode = id; caption.textContent = v.text;
    document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === id)));
    if (v.t) cam.to = { t: new T.Vector3(...v.t), yaw: v.yaw, pitch: v.pitch, dist: v.dist * (camera.aspect < 1 ? (id === 'overview' ? Math.min(3.2, 1.25 / camera.aspect) : 1.5) : 1) };
    else if (id === 'chase') { cam.to = null; cam.yaw = 0.6; cam.pitch = 0.22; cam.dist = 16; }
    camera.fov = id === 'cab' ? 62 : 42; camera.updateProjectionMatrix();
  }
  const MAXD = 800;
  const ptrs = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); cam.to = null; });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 1 && !grab) { cam.yaw -= (e.clientX - p[0]) * 0.005; cam.pitch = R.clamp(cam.pitch + (e.clientY - p[1]) * 0.004, 0.04, 1.45); }
    p[0] = e.clientX; p[1] = e.clientY;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = R.clamp(cam.dist * pinch / d, 5, MAXD); pinch = d; }
  });
  const up = e => { ptrs.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.to = null; cam.dist = R.clamp(cam.dist * Math.exp(e.deltaY * 0.0012), 5, MAXD); }, { passive: false });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key; if (k === 'ArrowLeft') cam.yaw += 0.08; else if (k === 'ArrowRight') cam.yaw -= 0.08; else if (k === 'ArrowUp') cam.pitch = R.clamp(cam.pitch + 0.05, 0.04, 1.45); else if (k === 'ArrowDown') cam.pitch = R.clamp(cam.pitch - 0.05, 0.04, 1.45); else if (k === '+' || k === '=') cam.dist = Math.max(5, cam.dist * 0.9); else if (k === '-') cam.dist = Math.min(MAXD, cam.dist * 1.1); else return; cam.to = null; });
  const P = {}, look = new T.Vector3();
  function placeCamera(dt) {
    const t = trains[follow];
    if (cam.mode === 'cab') {
      const lo = t.loco; tmp.set(0.34, 1.45, -0.7); lo.localToWorld(tmp); camera.position.copy(tmp); look.set(0.1, 1.1, 12); lo.localToWorld(look); camera.lookAt(look); return;
    }
    if (cam.mode === 'chase') { tmp.copy(t.cars[1].position); tmp.y += 1.2; cam.target.lerp(tmp, 1 - Math.exp(-dt * 5)); }
    else if (cam.to) { const k = 1 - Math.exp(-dt * 2.6); cam.target.lerp(cam.to.t, k); cam.yaw += (cam.to.yaw - cam.yaw) * k; cam.pitch += (cam.to.pitch - cam.pitch) * k; cam.dist += (cam.to.dist - cam.dist) * k; }
    const yaw = cam.mode === 'chase' ? cam.yaw + t.loco.rotation.y + Math.PI : cam.yaw, cp = Math.cos(cam.pitch);
    camera.position.set(cam.target.x + Math.sin(yaw) * cp * cam.dist, cam.target.y + Math.sin(cam.pitch) * cam.dist, cam.target.z + Math.cos(yaw) * cp * cam.dist);
    if (Math.abs(camera.position.x) < R.SIZE.x && Math.abs(camera.position.z) < R.SIZE.z) { const g = R.height(camera.position.x, camera.position.z).h + 0.6; if (camera.position.y < g) camera.position.y = g; }
    camera.lookAt(cam.target);
  }

  // sound: chuffs timed to the wheels, a whistle, a station bell
  let audio = null, noise = null, soundOn = false;
  function ensureAudio() { if (audio) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; audio = new AC(); noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  function chuff(gain) { if (!soundOn || !audio) return; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime; s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); s.connect(f); f.connect(g); g.connect(audio.destination); s.start(t); s.stop(t + 0.18); }
  function whistleSound() { if (!soundOn || !audio) return; const t = audio.currentTime, g = audio.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.08); g.gain.setValueAtTime(0.09, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.2); g.connect(audio.destination); [587, 698, 880].forEach(f => { const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.15); o.connect(g); o.start(t); o.stop(t + 1.25); }); }
  function whistle(t) { whistleSound(); t.whistling = 1.1; }

  const millWheel = scene.getObjectByName('MillWheel');
  let running = !reduce, last = performance.now(), time = 0;
  const vel = new T.Vector3();
  function trainEffects(t, dt) {
    const lo = t.loco, u = lo.userData, hidden = t.inTunnel;
    if (t.whistle) { t.whistle = false; whistle(t); }
    const beat = 0.5;                       // metres of travel between exhaust beats
    while (t.puff > beat) { t.puff -= beat; if (!hidden) for (let k = 0; k < 2; k++) { vel.set((Math.random() - 0.5) * 0.4, 2.6 + Math.random() * 0.8, (Math.random() - 0.5) * 0.4); emit(lo, u.stack, vel, 0.5, 3.2 + Math.random() * 1.6, 0.62 + Math.random() * 0.3); } if (t === trains[follow]) chuff(0.05 + 0.05 * R.clamp(t.v / t.cruise, 0, 1)); }
    if (t.v < 0.3 && Math.random() < dt * 5 && !hidden) { vel.set(0, 1.1, 0); emit(lo, u.stack, vel, 0.4, 3, 0.8); }
    if ((t.state === 'leave' && t.v < 3 || t.state === 'wait') && Math.random() < dt * 16) { const c = u.cyls[(Math.random() * 2) | 0]; vel.set((c.x > 0 ? 1 : -1) * (0.8 + Math.random()), 0.25, 0.4).applyQuaternion(lo.quaternion); emit(lo, c, vel, 0.45, 1.3, 1.25); }
    if (t.blower && !hidden && Math.random() < dt * 40) { vel.set((Math.random() - 0.5) * 0.8, 4.2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.8); emit(lo, u.stack, vel, 0.75, 4.5 + Math.random() * 2, 0.28 + Math.random() * 0.2); }
    if (t.whistling > 0) { t.whistling -= dt; vel.set(0, 2.4, 0); emit(lo, u.whistle, vel, 0.3, 0.9, 1.3); }
  }
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; time += dt;
    trains.forEach(t => { Tr.step(t, dt, running); trainEffects(t, dt); if (t.loading && t.atStop && t.atStop.cargo && R.yardCrane) R.yardCrane.busy = 0.5; });
    showStatus();
    for (const s of town.signals) { let clear = 0; for (const t of trains) if (t.line === s.line) { let d = (s.line.samples[s.i].s - t.s) * t.dir; d = ((d % s.line.length) + s.line.length) % s.line.length; if (d < 45 && t.state !== 'wait') clear = 1; } s.clear += (clear - s.clear) * Math.min(1, dt * 5); s.arm.rotation.z = -s.clear * 0.9; s.red.emissiveIntensity = 1.8 * (1 - s.clear); s.green.emissiveIntensity = 1.8 * s.clear; }
    let n = 0;
    for (let i = 0; i < MAXP; i++) { const p = parts[i]; if (p.life <= 0) { pa[i * 2 + 1] = 0; continue; } p.life -= dt; const k = 1 - p.life / p.max; p.v.x += (wind.x - p.v.x) * dt * 0.8; p.v.z += (wind.z - p.v.z) * dt * 0.8; p.v.y += (0.5 - p.v.y) * dt * 0.9; p.p.addScaledVector(p.v, dt); pp[i * 3] = p.p.x; pp[i * 3 + 1] = p.p.y; pp[i * 3 + 2] = p.p.z; pa[i * 2] = p.size * (1 + k * 5.5); pa[i * 2 + 1] = Math.min(1, k * 8) * (1 - k) * 0.6; pc[i] = p.shade + k * 0.3; n++; }
    pg.attributes.position.needsUpdate = pg.attributes.aInfo.needsUpdate = pg.attributes.aShade.needsUpdate = true;
    land.ripple.offset.y -= dt * 0.012; land.ripple.offset.x += dt * 0.004;
    millWheel.rotation.x -= dt * 0.7; town.extras.update(running ? dt : 0, time);
    placeCamera(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); smokeU.scale.value = h * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360)); }
  addEventListener('resize', resize); resize();

  document.querySelectorAll('#views button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('#run').addEventListener('click', () => { running = !running; $('#run').textContent = running ? '全线停车' : '全线发车'; $('#run').setAttribute('aria-pressed', String(running)); if (running) trains.forEach(t => { if (t.v < 0.1) t.whistle = true; }); });

  // the driving desk: levers for the selected train
  const sw = id => $('#' + id), setSw = (id, on) => sw(id).setAttribute('aria-checked', String(!!on));
  const lever = $('#throttle');
  function showLevers() {
    const t = trains[follow];
    lever.style.setProperty('--v', t.throttle / 1.6); lever.setAttribute('aria-valuenow', Math.round(t.throttle * 100)); $('#throttle-val').textContent = Math.round(t.throttle * 100) + '%';
    setSw('brake', t.brake); setSw('doors', t.doorsWant); setSw('cargo', t.cargoWant > 0.5); setSw('blower', t.blower);
    sw('doors').disabled = !t.hasCoach; sw('cargo').disabled = !t.hasFreight;
    document.querySelectorAll('#trains button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === follow)));
  }
  let statusText = '';
  function showStatus() {
    const t = trains[follow], bits = [t.name, Math.round(t.v * 8) + ' km/h'];
    bits.push(t.loading ? (t.cargoWant > t.cargo ? '装货中 ' : '卸货中 ') + Math.round(t.cargo * 100) + '%' : t.doors > 0.5 ? '车门已开' : t.state === 'wait' ? '停靠 ' + t.atStop.name : t.brake || !running ? (t.v > 0.05 ? '刹车中' : '已停车') : t.inTunnel ? '隧道里' : '运行中');
    if (t.hasFreight && !t.loading) bits.push('货 ' + Math.round(t.cargo * 100) + '%');
    const s = bits.join(' · '); if (s !== statusText) { statusText = s; $('#status').textContent = s; }
    if (t.doorsWant !== (sw('doors').getAttribute('aria-checked') === 'true') || (t.cargoWant > 0.5) !== (sw('cargo').getAttribute('aria-checked') === 'true')) showLevers();
  }
  function selectTrain(i, look) { follow = i; showLevers(); if (look) { caption.textContent = '现在驾驶：' + trains[i].name + '。'; if (cam.mode !== 'cab' && cam.mode !== 'chase') setView('chase'); } }
  function act(what, on) { const r = Tr.control(trains[follow], what, on); if (r !== true) caption.textContent = r + '。'; showLevers(); return r === true; }
  trains.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t.name; b.addEventListener('click', () => selectTrain(i, true)); $('#trains').appendChild(b); });
  const setThrottle = e => { const r = lever.querySelector('.slot').getBoundingClientRect(); act('throttle', (1 - R.clamp((e.clientY - r.top) / r.height, 0, 1)) * 1.6); };
  lever.addEventListener('pointerdown', e => { lever.setPointerCapture(e.pointerId); lever.dataset.drag = '1'; setThrottle(e); });
  lever.addEventListener('pointermove', e => { if (lever.dataset.drag) setThrottle(e); });
  ['pointerup', 'pointercancel'].forEach(n => lever.addEventListener(n, () => { delete lever.dataset.drag; }));
  lever.addEventListener('keydown', e => { const t = trains[follow], d = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1, PageUp: 0.4, PageDown: -0.4 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); act('throttle', t.throttle + d); } else if (e.key === 'Home') act('throttle', 0); else if (e.key === 'End') act('throttle', 1.6); });
  ['brake', 'doors', 'cargo', 'blower'].forEach(id => sw(id).addEventListener('click', () => { const t = trains[follow], now = id === 'brake' ? t.brake : id === 'doors' ? t.doorsWant : id === 'cargo' ? t.cargoWant > 0.5 : t.blower; act(id, !now); }));
  sw('whistle').addEventListener('click', () => { act('whistle'); sw('whistle').classList.add('on'); setTimeout(() => sw('whistle').classList.remove('on'), 400); });
  showLevers();

  // Extending the layout. Models are placed, moved, turned and removed at once; a line that is laid, changed or removed
  // is built when the page is opened again (the land is cut to the track), and the page comes back where it was.
  const LAY = R.LAY, builder = $('#builder'), hint = $('#build-hint'), ray = new T.Raycaster(), ndc = new T.Vector2();
  let tool = null, laying = null, grab = null, sel = null; const marks = new T.Group(), handles = new T.Group(); scene.add(marks, handles);
  const MODEL_R = { house: 1.6, church: 2.6, tank: 1.4, grove: 3, farm: 5.5, sawmill: 5, fair: 5.2, lighthouse: 2, castle: 5, signalbox: 4, coaling: 7, windpump: 3, hotel: 6, minirail: 7, display: 9, sidings: 9, roundhouse: 15, museum: 9 };
  const LEVELLED = { sidings: 1, roundhouse: 1, display: 1, museum: 1, coaling: 1 }, MAX_LINES = 12, round1 = v => Math.round(v * 10) / 10;
  const KEEP = 'minest.rail.editing';
  function reopen(text) { try { sessionStorage.setItem(KEEP, JSON.stringify({ t: cam.target.toArray(), yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, text, tool: tool === 'edit' ? 'edit' : null })); } catch (e) { /* the page still reloads */ } location.reload(); }
  function setTool(t) {
    tool = t; canvas.classList.toggle('placing', !!t); document.querySelectorAll('#models button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.model === t)));
    $('#lay').setAttribute('aria-pressed', String(t === 'lay')); $('#edit').setAttribute('aria-pressed', String(t === 'edit'));
    if (t !== 'lay') { laying = null; marks.clear(); $('#lay-done').disabled = true; }
    select(null); showHandles();
  }
  // why a model cannot stand here, or nothing
  function siteProblem(type, x, z, r, self) {
    if (Math.abs(x) > R.SIZE.x - r || Math.abs(z) > R.SIZE.z - r) return '太靠边了';
    if (type !== 'lighthouse' && R.height(x, z).h < 0.1) return '这里是水面';
    if (R.lines.some(l => R.nearest(l, x, z).d < r + 1.2)) return '离铁轨太近';
    if (R.RESERVED.some(q => q !== self && (q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + 0.5) ** 2)) return '这里已经有建筑';
    return null;
  }
  const claims = new Map();
  function claim(p) { const c = [p.x, p.z, p.r]; claims.set(p, c); R.RESERVED.push(c); }
  function unclaim(p) { const c = claims.get(p) || R.RESERVED.find(q => q[0] === p.x && q[1] === p.z && q[2] === p.r); const i = R.RESERVED.indexOf(c); if (i >= 0) R.RESERVED.splice(i, 1); claims.delete(p); return c; }
  function addModel(type, x, z, rot) {
    if (!R.models[type]) return '没有这个模型'; const r = MODEL_R[type] || 3, bad = siteProblem(type, x, z, r);
    if (bad) return bad;
    if (LAY.additions.places.length >= 200) return '最多放两百个模型';
    const p = LAY.add('place', { type, x: round1(x), z: round1(z), rot: rot === undefined ? Math.round(Math.random() * 62) / 10 : rot, r });
    claim(p); town.extras.place(p); return LAY.save() ? true : '已放下，但这个浏览器不让保存';
  }
  function addLine(pts) {
    if (!Array.isArray(pts) || pts.length < 4) return '至少要四个点才能连成环线';
    pts = pts.map(p => [round1(p[0]), round1(p[1])]);
    const bad = loopProblem(pts); if (bad) return bad;
    if (LAY.additions.lines.length >= MAX_LINES) return '最多自建十二条线';
    LAY.add('line', { pts }); return LAY.save() ? true : '这个浏览器不让保存，新线留不下来';
  }
  // a loop with a line joined to it keeps its shape: the joined line's ends sit on its rails
  const hasBranch = add => LAY.additions.lines.some(l => l.nodes && l.nodes[0].on === 'user' + add.id) ? '这条线上接着岔线，先删掉岔线再改它' : null;
  function loopProblem(pts) {
    if (!LAY.validLine(pts)) return '点太挤了：相邻两点至少隔 3 米，整条线至少 8 米见方';
    if (pts.some(p => Math.abs(p[0]) > R.SIZE.x - 4 || Math.abs(p[1]) > R.SIZE.z - 4)) return '有的点太靠边';
    return null;
  }
  // a point on a line that a new line can join: the lines of the layout and loops the visitor laid, not other joined lines
  function snap(x, z, only) { let best = null; for (const l of R.lines) { if (l.joined || (only && l.id !== only)) continue; const q = R.nearest(l, x, z); if (q.d < 2.6 && (!best || q.d < best.d)) best = { d: q.d, line: l, i: q.i, p: l.samples[q.i] }; } return best; }
  // A joined line: nodes [{x, z, on}, free points…, {x, z, on}] with both ends on one line. It is laid so that the
  // stretch of the old line it bypasses is the shorter way round; the rest of the old line closes its loop.
  function joinProblem(nodes, self) {
    if (!LAY.validJoin(nodes)) return '点太挤了：相邻两点至少隔 3 米，两头都要落在同一条线上';
    const base = R.lines.find(l => l.id === nodes[0].on && !l.joined); if (!base) return '只能接在原有线路或自建环线上';
    const a = R.nearest(base, nodes[0].x, nodes[0].z), b = R.nearest(base, nodes[nodes.length - 1].x, nodes[nodes.length - 1].z), n = base.samples.length;
    if (a.d > 3 || b.d > 3) return '两头要落在铁轨上';
    const way = (b.i - a.i + n) % n * base.step; if (Math.min(way, base.length - way) < 12) return '分岔点和回来的点至少隔 12 米';
    if (base.length - Math.min(way, base.length - way) < 60) return '这条线太短，容不下岔线';
    const free = nodes.slice(1, -1);
    if (free.some(q => Math.abs(q.x) > R.SIZE.x - 4 || Math.abs(q.z) > R.SIZE.z - 4)) return '有的点太靠边';
    if (free.some(q => R.lines.some(l => !(self && l.def && l.def.add === self) && R.nearest(l, q.x, q.z).d < 2.5))) return '中间的点离别的铁轨太近（至少 2.5 米）';
    return null;
  }
  function orient(nodes) { const base = R.lines.find(l => l.id === nodes[0].on), n = base.samples.length, a = R.nearest(base, nodes[0].x, nodes[0].z).i, b = R.nearest(base, nodes[nodes.length - 1].x, nodes[nodes.length - 1].z).i; return (b - a + n) % n > n / 2 ? nodes.slice().reverse() : nodes; }
  function addJoin(nodes) {
    nodes = nodes.map(q => q.on ? { x: round1(q.x), z: round1(q.z), on: q.on } : { x: round1(q.x), z: round1(q.z) });
    const bad = joinProblem(nodes); if (bad) return bad;
    if (LAY.additions.lines.length >= MAX_LINES) return '最多自建十二条线';
    LAY.add('line', { nodes: orient(nodes), thrown: true }); return LAY.save() ? true : '这个浏览器不让保存，新线留不下来';
  }
  function landPoint(e) { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(land.land)[0]; return hit ? hit.point : null; }
  const red = K.mat(0xd8402e, 0.5), blue = K.mat(0x2f6fd0, 0.5), gold = K.mat(0xe8b23a, 0.4), ball = new T.SphereGeometry(1, 14, 10);
  function mark(x, z, on) { const y = on ? on.y : R.height(x, z).h, m = K.cone(marks, 0.5, 1.6, on ? blue : red, x, y + 0.8, z); m.rotation.x = Math.PI; const q = laying[laying.length - 2]; if (q) K.beam(marks, [q.x, (q.y === undefined ? R.height(q.x, q.z).h : q.y) + 0.5, q.z], [x, y + 0.5, z], 0.12, red); }

  // the switches: one for each joined line, a lever in the panel and a stand beside the rails
  const joinedLines = R.lines.filter(l => l.joined), stands = [];
  function setSwitch(line, on) { line.thrown = !!on; line.def.add.thrown = line.thrown; LAY.save(); showSwitches(); return line.thrown; }
  function showSwitches() {
    document.querySelectorAll('#switches button').forEach((b, i) => { const l = joinedLines[i]; b.setAttribute('aria-pressed', String(l.thrown)); b.textContent = l.name + '道岔：' + (l.thrown ? '进岔线' : '走原线'); });
    stands.forEach((s, i) => { const on = joinedLines[i].thrown; s.arm.rotation.z = on ? -0.6 : 0.6; s.lamp.material = on ? s.amber : s.green; });
  }
  joinedLines.forEach(line => {
    const b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', () => { setSwitch(line, !line.thrown); hint.textContent = line.name + (line.thrown ? '：道岔已扳向岔线，下一列经过的车会开进去。' : '：道岔已扳回原线。'); }); $('#switches').appendChild(b);
    const q = line.from.samples[line.from.at(line.fromS, {}).i], g = new T.Group(); g.position.set(q.x + q.tz * 1.5, q.y - 0.1, q.z - q.tx * 1.5); g.rotation.y = Math.atan2(q.tx, q.tz); g.name = 'Switch'; scene.add(g);
    const iron = K.mat(0x1c1d1f, 0.6), s = { g, line, amber: new T.MeshStandardMaterial({ color: 0xffb030, emissive: 0xff8a00, emissiveIntensity: 1.6 }), green: new T.MeshStandardMaterial({ color: 0x36d06a, emissive: 0x18b050, emissiveIntensity: 1.6 }) };
    K.box(g, 0.5, 0.12, 0.5, iron, 0, 0.06, 0); K.cyl(g, 0.05, 1.3, iron, 0, 0.7, 0);
    s.arm = new T.Group(); s.arm.position.set(0, 0.25, 0); g.add(s.arm); K.cyl(s.arm, 0.035, 0.9, K.mat(0xc8c2b4, 0.5), 0, 0.45, 0.14); K.box(s.arm, 0.12, 0.12, 0.12, red, 0, 0.92, 0.14);
    s.lamp = new T.Mesh(ball, s.green); s.lamp.scale.setScalar(0.16); s.lamp.position.set(0, 1.45, 0); g.add(s.lamp);
    s.hit = new T.Mesh(ball, new T.MeshBasicMaterial({ visible: false })); s.hit.scale.setScalar(1.3); s.hit.position.set(0, 0.8, 0); g.add(s.hit); s.hit.userData.stand = s;
    stands.push(s);
  });
  showSwitches();

  // changing what was built: every point of the visitor's lines and every model of theirs gets a handle
  function showHandles() {
    handles.clear(); if (tool !== 'edit') return;
    LAY.additions.lines.forEach(add => (add.nodes || add.pts).forEach((q, i) => {
      const x = add.nodes ? q.x : q[0], z = add.nodes ? q.z : q[1], on = add.nodes && q.on ? snap(x, z, q.on) : null, y = on ? on.p.y : Math.max(R.height(x, z).h, R.WATER);
      const m = new T.Mesh(ball, on ? blue : red); m.scale.setScalar(0.9); m.position.set(on ? on.p.x : x, y + 1.3, on ? on.p.z : z); m.userData.h = { add, i, end: !!(add.nodes && q.on) }; handles.add(m);
    }));
    LAY.additions.places.forEach(p => { const m = new T.Mesh(ball, gold); m.scale.setScalar(0.9); m.position.set(p.x, R.height(p.x, p.z).h + (p.r || 3) * 0.6 + 3, p.z); m.userData.h = { place: p }; handles.add(m); });
    handles.children.forEach(m => { m.renderOrder = 5; if (sel && same(sel, m.userData.h)) m.scale.setScalar(1.4); });
  }
  const same = (a, b) => a.place ? a.place === b.place : a.add === b.add && a.i === b.i;
  function select(h) {
    sel = h; const box = $('#sel'); box.hidden = !h; if (!h) return;
    $('#sel-left').hidden = $('#sel-right').hidden = !h.place; $('#sel-point').hidden = !!h.place || h.end || (h.add.nodes ? h.add.nodes.length <= 2 : h.add.pts.length <= 4);
    $('#sel-del').textContent = h.place ? '删除这个模型' : '删除整条线';
    handles.children.forEach(m => m.scale.setScalar(same(h, m.userData.h) ? 1.4 : 0.9));
    hint.textContent = h.place ? '拖动金色圆球可以挪动这个模型，也可以转向或删除。' : h.end ? '这是接在原线上的一头：沿着原线拖动可以挪动道岔。' : '拖动圆球可以改线；松手后沙盘会重新铺这条线。';
  }
  function pick(e, group) { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(group, false)[0]; return hit ? hit.object : null; }
  function moveModel(p, x, z) {
    const objs = R.placed.get(p) || [], dx = x - p.x, dz = z - p.z, dy = R.height(x, z).h - R.height(p.x, p.z).h;
    objs.forEach(o => { o.position.x += dx; o.position.z += dz; o.position.y += dy; }); p.x = x; p.z = z;
  }
  function turnModel(p, a) { const objs = R.placed.get(p) || []; town.extras.turn(objs, p.x, p.z, a); p.turn = round1(((p.turn || 0) + a) * 100) / 100; LAY.save(); if (!objs.length) reopen('转好了。'); }
  function removeModel(p) { (R.placed.get(p) || []).forEach(o => o.parent && o.parent.remove(o)); const had = (R.placed.get(p) || []).length; R.placed.delete(p); unclaim(p); LAY.remove(p.id); LAY.save(); if (!had || LEVELLED[p.type]) reopen('已删除。'); }
  // the point a handle was dragged to goes into the line if the line can still be built
  function movePoint(h, x, z) {
    const add = h.add;
    if (add.nodes) {
      const nodes = add.nodes.map(q => Object.assign({}, q)), q = nodes[h.i];
      if (h.end) { const on = snap(x, z, q.on); if (!on) return '这一头要留在原来那条线上'; q.x = round1(on.p.x); q.z = round1(on.p.z); } else { q.x = round1(x); q.z = round1(z); }
      const bad = joinProblem(nodes, add); if (bad) return bad; add.nodes = orient(nodes); return null;
    }
    const pts = add.pts.map(q => q.slice()); pts[h.i] = [round1(x), round1(z)];
    const bad = hasBranch(add) || loopProblem(pts); if (bad) return bad; add.pts = pts; return null;
  }

  let downAt = null;
  canvas.addEventListener('pointerdown', e => {
    downAt = [e.clientX, e.clientY]; grab = null;
    if (tool === 'edit') { const m = pick(e, handles.children); if (m) { const h = m.userData.h; grab = { m, h, from: m.position.clone(), moved: false, start: h.place ? [h.place.x, h.place.z] : null }; if (h.place) grab.claim = unclaim(h.place); } }
  });
  canvas.addEventListener('pointermove', e => {
    if (!grab || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) <= 6) return; const p = landPoint(e); if (!p) return;
    grab.moved = true; grab.to = p.clone(); grab.m.position.set(p.x, grab.m.position.y, p.z);
    if (grab.h.place) moveModel(grab.h.place, p.x, p.z);
  });
  const drop = e => {
    const g = grab; grab = null; if (!g) return;
    if (!g.moved || e.type === 'pointercancel') { if (g.moved) { g.m.position.copy(g.from); if (g.h.place) moveModel(g.h.place, g.start[0], g.start[1]); } if (g.h.place) claim(g.h.place); select(g.h); return; }
    if (g.h.place) {
      const p = g.h.place, x = round1(g.to.x), z = round1(g.to.z), bad = siteProblem(p.type, x, z, p.r || 3);
      if (bad) { moveModel(p, g.start[0], g.start[1]); claim(p); showHandles(); hint.textContent = bad + '，模型放回原处了。'; return; }
      moveModel(p, x, z); claim(p); LAY.save(); select(g.h); showHandles(); hint.textContent = '挪好了。';
      if (LEVELLED[p.type] || !(R.placed.get(p) || []).length) reopen('挪好了，地面已经重新整平。');
      return;
    }
    const bad = movePoint(g.h, g.to.x, g.to.z);
    if (bad) { showHandles(); hint.textContent = bad + '，这个点放回原处了。'; return; }
    LAY.save(); reopen('线路改好了。');
  };
  canvas.addEventListener('pointerup', e => {
    if (grab) { drop(e); return; }
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    if (!tool) { const m = stands.length && pick(e, stands.map(s => s.hit)); if (m) { const s = m.userData.stand; setSwitch(s.line, !s.line.thrown); caption.textContent = s.line.name + (s.line.thrown ? '：道岔扳向岔线。' : '：道岔扳回原线。'); } return; }
    if (tool === 'edit') { select(null); hint.textContent = '点一个圆球选中它：红色是线上的点，蓝色是接在原线上的一头，金色是模型。'; return; }
    const p = landPoint(e); if (!p) return;
    if (tool === 'lay') {
      const first = laying.length === 0, join = !first && laying[0].on, on = first ? snap(p.x, p.z) : join ? snap(p.x, p.z, join) : null;
      if (on) {
        laying.push({ x: on.p.x, z: on.p.z, y: on.p.y, on: on.line.id }); mark(on.p.x, on.p.z, on.p);
        if (first) { hint.textContent = '从「' + on.line.name + '」分岔出去了。接着点岔线要经过的地方，最后点回这条线上，接成一条带道岔的岔线。'; return; }
        const r = addJoin(laying); if (r === true) reopen('岔线接好了，道岔扳向岔线；列车经过时会开进去。'); else { laying.pop(); marks.remove(marks.children[marks.children.length - 1], marks.children[marks.children.length - 2]); hint.textContent = r + '。'; }
        return;
      }
      laying.push({ x: p.x, z: p.z }); mark(p.x, p.z, null);
      $('#lay-done').disabled = !!join || laying.length < 4;
      hint.textContent = join ? '已定 ' + (laying.length - 1) + ' 个点。点回原线（会变成蓝色）就接上。' : '已定 ' + laying.length + ' 个点' + (laying.length < 4 ? '，至少四个。' : '，可以连成环线了。');
      return;
    }
    const type = tool, r = addModel(type, p.x, p.z); hint.textContent = r === true ? '放好了，可以接着放。' : r + '。';
    if (r === true && LEVELLED[type]) reopen('放好了，地面已经整平。');
  });
  canvas.addEventListener('pointercancel', drop);
  $('#build').addEventListener('click', () => { const open = builder.hidden; builder.hidden = !open; $('#build').setAttribute('aria-pressed', String(open)); if (!open) setTool(null); });
  document.querySelectorAll('#models button').forEach(b => b.addEventListener('click', () => { setTool(tool === b.dataset.model ? null : b.dataset.model); hint.textContent = tool ? '点沙盘上的空地放下「' + b.textContent + '」。' : '选一个模型，再点沙盘上的空地放下去。'; }));
  $('#lay').addEventListener('click', () => { if (tool === 'lay') { setTool(null); hint.textContent = '已取消铺轨。'; return; } setTool('lay'); laying = []; hint.textContent = '第一下点在已有的铁轨上，就是接一条带道岔的岔线；点在空地上，就是铺一条独立的环线（至少四个点，再点「连成环线」）。山会自动开隧道，过河自动架桥。'; });
  $('#lay-done').addEventListener('click', () => { const r = addLine((laying || []).map(q => [q.x, q.z])); if (r === true) reopen('新环线铺好了，上面有一列车。'); else hint.textContent = r + '。'; });
  $('#edit').addEventListener('click', () => { if (tool === 'edit') { setTool(null); hint.textContent = '选一个模型，再点沙盘上的空地放下去。'; return; } setTool('edit'); hint.textContent = LAY.additions.order.length ? '拖动圆球：红色是线上的点，蓝色是接在原线上的一头，金色是模型。点一下圆球可以转向或删除。' : '还没有扩建过，先放一个模型或铺一条线。'; });
  $('#sel-left').addEventListener('click', () => { if (sel && sel.place) turnModel(sel.place, Math.PI / 8); });
  $('#sel-right').addEventListener('click', () => { if (sel && sel.place) turnModel(sel.place, -Math.PI / 8); });
  $('#sel-point').addEventListener('click', () => {
    if (!sel || sel.place) return; const add = sel.add, key = add.nodes ? 'nodes' : 'pts', next = add[key].filter((q, i) => i !== sel.i), bad = add.nodes ? joinProblem(next, add) : hasBranch(add) || loopProblem(next);
    if (bad) { hint.textContent = bad + '，这个点删不得。'; return; } add[key] = next; LAY.save(); reopen('这个点删掉了。');
  });
  $('#sel-del').addEventListener('click', () => { if (!sel) return; if (sel.place) { const p = sel.place; select(null); removeModel(p); showHandles(); hint.textContent = '模型已删除。'; return; } LAY.remove(sel.add.id); LAY.save(); reopen('这条线已删除。'); });
  $('#undo').addEventListener('click', () => {
    const id = LAY.newest(); if (id === undefined) { hint.textContent = '还没有扩建过。'; return; }
    const p = LAY.additions.places.find(q => q.id === id);
    if (p) { select(null); removeModel(p); showHandles(); hint.textContent = '撤销了最后放的模型。'; return; }
    LAY.remove(id); LAY.save(); reopen('撤销了最后铺的线。');
  });
  $('#clear').addEventListener('click', () => { if (!LAY.additions.order.length) { hint.textContent = '还没有扩建过。'; return; } LAY.additions = { places: [], lines: [], order: [], seq: 0 }; LAY.save(); reopen('扩建的都清掉了。'); });
  // back where the visitor was after a line was rebuilt
  window.SteamRailWorld = { layout: LAY, models: R.models, registerModel: (name, fn) => { R.models[name] = fn; }, addModel, addLine, addJoin, moveModel: (p, x, z) => { const bad = siteProblem(p.type, x, z, p.r || 3, unclaim(p)); if (bad) { claim(p); return bad; } moveModel(p, round1(x), round1(z)); claim(p); return LAY.save(); }, turnModel, removeModel, switches: joinedLines, setSwitch: (i, on) => setSwitch(joinedLines[i], on), trains, control: (i, what, on) => Tr.control(trains[i], what, on), selectTrain };
  $('#light').addEventListener('click', () => setMood(order[(order.indexOf(mood) + 1) % 3]));
  $('#sound').addEventListener('click', () => { soundOn = !soundOn; if (soundOn) { ensureAudio(); if (audio && audio.state === 'suspended') audio.resume(); } $('#sound').textContent = soundOn ? '关闭声音' : '开启声音'; $('#sound').setAttribute('aria-pressed', String(soundOn)); });
  if (reduce) { $('#run').textContent = '发车'; $('#run').setAttribute('aria-pressed', 'false'); }
  setView(params.get('view') in VIEWS ? params.get('view') : 'overview');
  if (cam.to) { cam.target.copy(cam.to.t); cam.yaw = cam.to.yaw; cam.pitch = cam.to.pitch; cam.dist = cam.to.dist; }
  try { const k = sessionStorage.getItem(KEEP); if (k) { sessionStorage.removeItem(KEEP); const o = JSON.parse(k); cam.to = null; cam.mode = 'free'; cam.target.fromArray(o.t); cam.yaw = o.yaw; cam.pitch = o.pitch; cam.dist = o.dist; builder.hidden = false; $('#build').setAttribute('aria-pressed', 'true'); if (o.tool) setTool(o.tool); if (o.text) hint.textContent = o.text; } } catch (e) { /* start from the overview */ }
  window.__rail = { land, scene, camera, cam, trains, town, setView, setMood, renderer, get running() { return running; } };
  requestAnimationFrame(frame);
})();
