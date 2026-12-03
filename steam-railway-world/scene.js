(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, K = window.SteamRailKit, Tr = window.SteamRailTrain;
  const $ = s => document.querySelector(s), canvas = $('#view'), caption = $('#caption');
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600 || params.get('q') === 'low';
  const quality = small ? 'low' : 'high';
  const renderer = new T.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.physicallyCorrectLights = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.1, 900);
  scene.fog = new T.FogExp2(0xbfd0de, 0.0016);

  // sky dome with a painted gradient, like the backdrop behind a layout
  const skyU = { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sunDir: { value: new T.Vector3() }, sunCol: { value: new T.Color() }, stars: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, low, sunDir, sunCol; uniform float stars; varying vec3 d; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = mix(mid, top, smoothstep(0.0, 0.55, y)); c = mix(low, c, smoothstep(-0.12, 0.08, y)); float s = max(dot(n, sunDir), 0.0); c += sunCol * (pow(s, 6.0) * 0.35 + pow(s, 400.0) * 3.0); vec2 g = floor(n.xz / max(0.15, n.y + 0.3) * 90.0); c += stars * step(0.9965, h(g)) * smoothstep(0.02, 0.3, y) * (0.5 + 0.5 * h(g + 3.0)); gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(sky);
  const hemi = new T.HemisphereLight(0xffffff, 0x4a4436, 0.7), sun = new T.DirectionalLight(0xffffff, 1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 60, bottom: -60, near: 10, far: 320 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
  scene.add(hemi, sun, sun.target);

  // the room: a dark floor and the layout's timber fascia
  const fascia = new T.Group(); scene.add(fascia);
  const oak = K.mat(0x4a2f1c, 0.55), W = R.SIZE.x, D = R.SIZE.z;
  K.box(fascia, W * 2 + 2.4, 3.4, 1.2, oak, 0, -3.3, D + 0.6); K.box(fascia, W * 2 + 2.4, 3.4, 1.2, oak, 0, -3.3, -D - 0.6); K.box(fascia, 1.2, 3.4, D * 2, oak, W + 0.6, -3.3, 0); K.box(fascia, 1.2, 3.4, D * 2, oak, -W - 0.6, -3.3, 0);
  K.box(fascia, W * 2 + 3, 0.3, 1.5, K.mat(0x2e1c10, 0.5), 0, -1.5, D + 0.75); K.box(fascia, W * 2 + 3, 0.3, 1.5, K.mat(0x2e1c10, 0.5), 0, -1.5, -D - 0.75);
  const plate = K.canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#b8923f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a10'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#2a1c08'; c.font = 'bold 26px Georgia, serif'; c.textAlign = 'center'; c.fillText('MINEST VALE & HIGHFOLD RAILWAY', w / 2, 41); });
  K.add(fascia, new T.PlaneGeometry(14, 1.75), new T.MeshStandardMaterial({ map: plate, roughness: 0.35, metalness: 0.7 }), 0, -3.2, D + 1.21);
  const floor = new T.Mesh(new T.CircleGeometry(420, 48), new T.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -5; floor.receiveShadow = true; scene.add(floor);

  const land = window.SteamRailBuild.buildLand(scene, quality);
  window.SteamRailBuild.buildTrack(scene, quality);
  const town = window.SteamRailTown.build(scene, quality);
  const main = R.lines[0], hill = R.lines[1];
  const stationS = main.samples[R.nearest(main, -17, 28).i].s, haltS = hill.samples[R.nearest(hill, -26.5, 1.6).i].s;
  const trains = [
    Tr.makeTrain(scene, main, { name: '客运快车', seed: 1, body: 0x1f4a36, wheel: 0x8a1f1a, coach: 0x7a1f22, cars: ['coach', 'coach', 'coach', 'coach', 'coach'], start: stationS - 70, cruise: 7.5, dir: 1, stops: [{ s: stationS + 11, wait: 9, name: '明谷站' }] }),
    Tr.makeTrain(scene, hill, { name: '山线货运', seed: 2, body: 0x1c1d20, wheel: 0x2a2c2e, cars: ['box', 'log', 'tank', 'coal', 'box', 'log', 'caboose'], start: haltS + 60, cruise: 5, dir: 1, stops: [{ s: haltS + 9, wait: 7, name: '高坡小站' }] })
  ];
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
    day: { label: '白天', top: 0x3f7fc4, mid: 0xa9cbe6, low: 0xdfe6e4, sun: [70, 95, 45], sunCol: 0xfff3dc, sunI: 2.3, hemi: 0.75, hemiSky: 0xdfeaff, fog: 0xc4d4e0, exp: 1.0, win: 0.0, lamp: 0.15, stars: 0, smoke: 0xffffff },
    dusk: { label: '黄昏', top: 0x2a3566, mid: 0xd0795a, low: 0xf2b06a, sun: [-110, 26, 30], sunCol: 0xffa25a, sunI: 1.9, hemi: 0.42, hemiSky: 0xb7a0c8, fog: 0xc98f72, exp: 1.02, win: 1.5, lamp: 1.6, stars: 0.15, smoke: 0xffd2b0 },
    night: { label: '夜晚', top: 0x04060f, mid: 0x0c1430, low: 0x1c2644, sun: [60, 80, -50], sunCol: 0x8fa8ff, sunI: 0.5, hemi: 0.22, hemiSky: 0x40508a, fog: 0x0b1020, exp: 1.18, win: 2.6, lamp: 3, stars: 1, smoke: 0x7684a6 }
  };
  const order = ['day', 'dusk', 'night']; let mood = params.get('light') in MOODS ? params.get('light') : 'day';
  const townLights = []; town.lights.slice(0, small ? 6 : 14).forEach(p => { const l = new T.PointLight(0xffc46b, 0, 9, 2); l.position.set(p[0], p[1] + 0.1, p[2]); scene.add(l); townLights.push(l); });
  function setMood(id) {
    mood = id; const m = MOODS[id];
    skyU.top.value.set(m.top); skyU.mid.value.set(m.mid); skyU.low.value.set(m.low); skyU.sunCol.value.set(m.sunCol).multiplyScalar(id === 'night' ? 0.5 : 1); skyU.stars.value = m.stars;
    sun.position.set(m.sun[0], m.sun[1], m.sun[2]); skyU.sunDir.value.copy(sun.position).normalize(); sun.color.set(m.sunCol); sun.intensity = m.sunI;
    hemi.intensity = m.hemi; hemi.color.set(m.hemiSky); scene.fog.color.set(m.fog); renderer.toneMappingExposure = m.exp;
    town.glow.emissiveIntensity = m.win; town.lamp.emissiveIntensity = m.lamp; townLights.forEach(l => { l.intensity = id === 'day' ? 0 : id === 'dusk' ? 0.9 : 1.6; });
    trains.forEach(t => { t.lamp.intensity = id === 'day' ? 0 : id === 'dusk' ? 1.2 : 2.4; t.fire.intensity = id === 'day' ? 0 : 1.2; });
    smokeU.tint.value.set(m.smoke); land.water.material.color.set(id === 'night' ? 0x02060c : id === 'dusk' ? 0x1c2a36 : 0x1d4a55);
    $('#light').textContent = MOODS[order[(order.indexOf(id) + 1) % 3]].label;
  }
  setMood(mood);

  // camera: orbit around a target, or ride with a train
  const cam = { target: new T.Vector3(0, 1, 2), yaw: 0.0, pitch: 0.62, dist: 112, to: null, mode: 'overview' };
  let follow = 0;
  const bridgeAt = k => { const b = R.BRIDGES.find(x => x.kind === k), p = R.lines[b.line].samples[b.c]; return [p.x, p.y, p.z]; };
  const tp = hill.samples[hill.tunnels[1].i0 - 8];
  const VIEWS = {
    overview: { t: [0, 1, 2], yaw: 0, pitch: 0.62, dist: 112, text: '整座沙盘：干线绕外圈一周，山线在高处翻山过桥。' },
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
  const MAXD = 420;
  const ptrs = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); cam.to = null; });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 1) { cam.yaw -= (e.clientX - p[0]) * 0.005; cam.pitch = R.clamp(cam.pitch + (e.clientY - p[1]) * 0.004, 0.04, 1.45); }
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
  let running = !reduce, speed = 1, last = performance.now(), time = 0;
  const vel = new T.Vector3();
  function trainEffects(t, dt) {
    const lo = t.loco, u = lo.userData, hidden = t.inTunnel;
    if (t.whistle) { t.whistle = false; whistle(t); }
    const beat = 0.5;                       // metres of travel between exhaust beats
    while (t.puff > beat) { t.puff -= beat; if (!hidden) for (let k = 0; k < 2; k++) { vel.set((Math.random() - 0.5) * 0.4, 2.6 + Math.random() * 0.8, (Math.random() - 0.5) * 0.4); emit(lo, u.stack, vel, 0.5, 3.2 + Math.random() * 1.6, 0.62 + Math.random() * 0.3); } if (t === trains[follow]) chuff(0.05 + 0.05 * R.clamp(t.v / t.cruise, 0, 1)); }
    if (t.v < 0.3 && Math.random() < dt * 5 && !hidden) { vel.set(0, 1.1, 0); emit(lo, u.stack, vel, 0.4, 3, 0.8); }
    if ((t.state === 'leave' && t.v < 3 || t.state === 'wait') && Math.random() < dt * 16) { const c = u.cyls[(Math.random() * 2) | 0]; vel.set((c.x > 0 ? 1 : -1) * (0.8 + Math.random()), 0.25, 0.4).applyQuaternion(lo.quaternion); emit(lo, c, vel, 0.45, 1.3, 1.25); }
    if (t.whistling > 0) { t.whistling -= dt; vel.set(0, 2.4, 0); emit(lo, u.whistle, vel, 0.3, 0.9, 1.3); }
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    trains.forEach(t => { const c = t.cruise; t.cruise = c * speed; Tr.step(t, dt, running); t.cruise = c; trainEffects(t, dt); });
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
  $('#run').addEventListener('click', () => { running = !running; $('#run').textContent = running ? '停车' : '发车'; $('#run').setAttribute('aria-pressed', String(running)); if (running) trains.forEach(t => { if (t.v < 0.1) t.whistle = true; }); });
  $('#throttle').addEventListener('input', e => { speed = e.target.value / 100; });
  $('#whistle').addEventListener('click', () => whistle(trains[follow]));
  $('#train').addEventListener('click', () => { follow = 1 - follow; $('#train').textContent = follow ? '换到客运快车' : '换到货运列车'; caption.textContent = '现在跟随：' + trains[follow].name + '。'; if (cam.mode !== 'cab' && cam.mode !== 'chase') setView('chase'); });
  $('#light').addEventListener('click', () => setMood(order[(order.indexOf(mood) + 1) % 3]));
  $('#sound').addEventListener('click', () => { soundOn = !soundOn; if (soundOn) { ensureAudio(); if (audio && audio.state === 'suspended') audio.resume(); } $('#sound').textContent = soundOn ? '关闭声音' : '开启声音'; $('#sound').setAttribute('aria-pressed', String(soundOn)); });
  if (reduce) { $('#run').textContent = '发车'; $('#run').setAttribute('aria-pressed', 'false'); }
  setView(params.get('view') in VIEWS ? params.get('view') : 'overview');
  if (cam.to) { cam.target.copy(cam.to.t); cam.yaw = cam.to.yaw; cam.pitch = cam.to.pitch; cam.dist = cam.to.dist; }
  window.__rail = { scene, camera, cam, trains, town, setView, setMood, renderer, get running() { return running; } };
  requestAnimationFrame(frame);
})();
