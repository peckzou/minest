(function () {
  'use strict';
  const T = window.THREE;
  const { box, mesh, material, createMovement } = window.ClockMovement;
  const canvas = document.querySelector('#view');
  const caption = document.querySelector('#caption');
  const enter = document.querySelector('#enter');
  const pause = document.querySelector('#pause');
  const shutter = document.querySelector('#shutter');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: !compact.matches });
  } catch {
    caption.textContent = '此浏览器无法显示三维画面。请在支持 WebGL 的浏览器中打开。';
    enter.hidden = true;
    return;
  }
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  function lightPanels() {
    const studio = new T.Scene();
    studio.background = new T.Color().setRGB(.041,.051,.068);
    for (const [x,y,z,w,h,color,power] of [
      [-7,3,-5,8,4,0xffcc97,3.4], [6,4,6,5,7,0xb7ccf8,1.1],
      [1,9,-2,10,3,0xfaf4e5,1.9], [-5,0,7,2,5,0xe3aa79,.95],
      [7,1,-7,2,5,0xa4bfe2,.62]
    ]) {
      const radiance = new T.Color(color).convertSRGBToLinear().multiplyScalar(power);
      const panel = mesh(studio, new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({ color: radiance }), x,y,z,false);
      panel.lookAt(0,0,0);
    }
    const pmrem = new T.PMREMGenerator(renderer);
    const env = pmrem.fromScene(studio, .036).texture;
    pmrem.dispose();
    studio.traverse(o => { if (o.isMesh) { o.material.dispose(); o.geometry.dispose(); } });
    return env;
  }
  const study = new T.Scene();
  const movement = new T.Scene();
  study.environment = movement.environment = lightPanels();
  study.background = new T.Color(0x211913);
  movement.background = new T.Color().setRGB(.017, .012, .011);

  const clock = window.SpatialFurniture['vic-clock'](T);
  study.add(clock.group);
  const wall = material(0x26382d, .06, .8);
  const wood = material(0x492b1e, .12, .62);
  const woodEdge = material(0x67442b, .12, .54);
  const leather = material(0x542d20, .05, .85);
  const bookCloth = material(0x344039, .04, .78);
  box(study, wall, 0, 2, -.55, 8, 4, .16);
  box(study, wood, 0, .52, -.44, 8, 1.09, .08);
  for (let i = -5; i <= 5; i++) {
    box(study, woodEdge, i * .68, .55, -.39, .036, .91, .028);
    box(study, woodEdge, i * .68 + .34, .22, -.386, .57, .022, .019);
    box(study, woodEdge, i * .68 + .34, .90, -.386, .57, .022, .019);
  }
  for (const y of [.11, 1.02, 1.08]) box(study, woodEdge, 0,y,-.385,8,.033,.10);
  for (let i = -11; i <= 11; i++) box(study, i % 3 ? wood : woodEdge, .32*i,-.025,1,.317,.05,8);
  box(study, leather, 0,.008,.75,2.5,.013,1.30);
  for (const s of [-1,1]) {
    box(study, woodEdge, s*1.19,.016,.75,.025,.007,1.24);
    box(study, woodEdge, 0,.016,.75+s*.60,2.39,.007,.025);
  }
  for (const x of [-2.7, -1.49, 1.59, 2.8]) box(study, woodEdge, x, 1.43, -.23, .075, 2.71,.35);
  for (const x of [-2.095, 2.195]) {
    for (let tier = 0; tier < 5; tier++) {
      const y = .43 + tier * .47;
      box(study, wood, x,y,-.24,1.17,.044,.37);
      for (let i = 0; i < 17; i++) {
        const h = .18 + .16 * (.5 + .5 * Math.sin(i * 2.7 + tier));
        const spine = [bookCloth, leather, woodEdge][(i + tier * 2) % 3];
        box(study, spine, x-.53+i*.064,y+h/2+.024,-.205,.053,h,.25);
        box(study, woodEdge, x-.53+i*.064,y+h*.76+.024,-.078,.048,.009,.005);
      }
    }
  }

  function lamps(scene, size, keyPos, center, energy, ambient) {
    scene.add(new T.HemisphereLight(0xe8e8fa, 0x573a24, ambient));
    const key = new T.DirectionalLight(0xffc58a, energy);
    key.position.fromArray(keyPos);
    key.target.position.fromArray(center);
    key.castShadow = true;
    const s = key.shadow;
    const mapSize = compact.matches ? 1024 : 2048;
    s.mapSize.set(mapSize,mapSize);
    Object.assign(s.camera, { left:-size, right:size, top:size, bottom:-size, near:.1, far:size*5 });
    s.normalBias = size * .00055;
    s.bias = -.000065;
    scene.add(key, key.target);
    const fill = new T.DirectionalLight(0xb0c9ff, ambient * .7);
    fill.position.set(3,7,8);
    scene.add(fill);
  }
  lamps(study, 3, [-4,3.7,3], [0,1.3,0], 1.32, .20);
  lamps(movement, 14, [-24,8,-13], [0,0,0], 3.35, .17);
  const tick = createMovement(movement);
  const camera = new T.PerspectiveCamera(39, 1, .01, 130);
  const target = new T.Vector3();
  const look = (x,y,z,a,b,c) => { camera.position.set(x,y,z); camera.lookAt(target.set(a,b,c)); };
  const ease = t => t*t*(3-2*t);
  const lerp = T.MathUtils.lerp;
  const optics = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float')
    ? window.ClockOptics(renderer, camera) : null;
  let scale = 1;
  function resize() {
    const native = Math.min(devicePixelRatio, compact.matches ? 1 : 1.25);
    const budget = Math.sqrt((compact.matches ? 850000 : 2073600) / (innerWidth * innerHeight));
    renderer.setPixelRatio(Math.min(native, budget) * scale);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (optics && !compact.matches) optics.resize();
  }
  let state = 'study', elapsed = 0, mechanism = 0, travel = 0, last = 0, paused = false;
  let previousSource, shadowFrame = 0, frameCount = 0, frameTime = 0;
  function show(next) {
    state = next;
    elapsed = 0;
    if (next === 'study') travel = mechanism = 0;
    enter.disabled = next === 'dive';
    enter.textContent = next === 'city' ? '回到书房' : '穿过表盘';
    pause.hidden = next !== 'city';
    pause.textContent = paused ? '继续' : '暂停';
    caption.textContent = next === 'city' ? '擒纵轮拨动一秒，齿轮间的街巷亮起。'
      : next === 'dive' ? '正在穿过表盘…' : '穿过落地钟的表盘，看看一秒钟里藏着什么。';
  }
  paused = motion.matches;
  enter.addEventListener('click', () => show(state === 'city' ? 'study' : motion.matches ? 'city' : 'dive'));
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? '继续' : '暂停';
  });
  motion.addEventListener('change', () => {
    paused = motion.matches;
    pause.textContent = paused ? '继续' : '暂停';
    if (paused && state === 'dive') show('city');
  });
  function render(now) {
    const dt = last ? (now-last)/1000 : 0;
    last = now;
    elapsed += dt;
    const tall = camera.aspect < .9;
    let focus, source;
    shutter.style.opacity = 0;
    if (state === 'dive' && elapsed >= 4.65) {
      show('city');
      if (document.activeElement === document.body) enter.focus({ preventScroll: true });
    }
    if (state === 'study' || (state === 'dive' && elapsed < 2.32)) {
      const q = state === 'study' ? 0 : ease(Math.min(1, elapsed / 2.32));
      const z = lerp(tall ? 4.55 : 4.10, .165, q);
      look(lerp(tall ? .58 : 1.32, 0, q), lerp(1.55,1.93,q), z,
        lerp(tall ? 0 : -.35,0,q), lerp(1.31,1.93,q), .15);
      focus = Math.max(.018, camera.position.distanceTo(target));
      source = study;
      if (!motion.matches) clock.tick();
      if (state === 'dive') shutter.style.opacity = ease(Math.max(0,(q-.88)/.12));
    } else {
      if (!paused) {
        mechanism += Math.min(dt, .15);
        if (state === 'city') travel += dt;
      }
      tick(mechanism);
      const q = state === 'dive' ? ease((elapsed-2.32)/(4.65-2.32)) : 1;
      const glide = (1 - Math.cos(travel * Math.PI / 12)) / 2;
      look(lerp(1.5, lerp(tall ? 7.2 : 5.4, 3.65, glide), q),
        lerp(25, lerp(tall ? 15.1 : 10.3, 2.7, glide), q),
        lerp(24, lerp(tall ? 19.7 : 16.5, 8.7, glide), q),
        lerp(0, lerp(tall ? .1 : .7, -.2, glide), q),
        lerp(.45,.65,glide), lerp(-.8,lerp(.5,-.8,glide),q));
      camera.rotateZ(-.075 * glide);
      focus = camera.position.distanceTo(target) * lerp(.92, .79, glide);
      source = movement;
      if (state === 'dive') shutter.style.opacity = Math.max(0,1-(elapsed-2.32)*2.5);
    }
    if (source !== previousSource || (!compact.matches && !paused && shadowFrame++ % 6 === 0)) {
      renderer.shadowMap.needsUpdate = true;
    }
    previousSource = source;
    if (source === movement && !compact.matches && optics) optics.render(source, focus);
    else renderer.render(source,camera);
    if (state === 'city' && !paused && dt > 0) {
      frameTime += Math.min(dt, .25);
      if (++frameCount === 30) {
        if (frameTime > .54 && scale > .61) { scale = Math.max(.60, scale * .84); resize(); }
        frameCount = frameTime = 0;
      }
    }
    requestAnimationFrame(render);
  }
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = 0; });
  requestAnimationFrame(render);
})();
