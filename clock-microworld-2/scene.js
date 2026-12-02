(function () {
  'use strict';
  const T = window.THREE;
  const { box, mesh, material, createLongcase } = window.ClockLongcase;
  const canvas = document.querySelector('#view');
  const caption = document.querySelector('#caption');
  const enter = document.querySelector('#enter');
  const pause = document.querySelector('#pause');
  const strike = document.querySelector('#strike');
  const hood = document.querySelector('#hood');
  const trunk = document.querySelector('#trunk');
  const winding = document.querySelector('#winding');
  const keys = ['#going-key','#strike-key'].map(id => document.querySelector(id));
  const meters = ['#going-level','#strike-level'].map(id => document.querySelector(id));
  const sound = document.querySelector('#sound');
  const shutter = document.querySelector('#shutter');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: !compact.matches });
  } catch {
    caption.textContent = '此浏览器无法显示三维画面。请在支持 WebGL 的浏览器中打开。';
    enter.hidden = true;
    hood.hidden = sound.hidden = true;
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
  const scene = new T.Scene();
  const study = new T.Group();
  scene.add(study);
  scene.environment = lightPanels();
  if (!compact.matches && T.RGBELoader) new T.RGBELoader().load('assets/studio.hdr', hdr => {
    hdr.mapping=T.EquirectangularReflectionMapping;
    const pmrem=new T.PMREMGenerator(renderer);
    const indoor=pmrem.fromEquirectangular(hdr);
    scene.environment.dispose();
    scene.environment=indoor.texture;
    pmrem.dispose();
    hdr.dispose();
  });
  const studyColor = new T.Color(0x211913);
  const cutawayColor = new T.Color(0x10171d);
  const clock = createLongcase(scene);
  const dial=clock.face.dial.position;
  const dialScale=clock.face.dial.scale.x;
  const movementScale=clock.movement.scale.x/.15;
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
    return key;
  }
  const keyLight=lamps(scene, 2.3, [-3,4.3,3.2], [0,1.45,0], 1.25, .25);
  const caseFill=new T.DirectionalLight(0xeed9c7,.42);
  caseFill.position.set(1,.65,4);
  caseFill.target.position.set(0,1.2,0);
  scene.add(caseFill,caseFill.target);
  const dialFill=new T.DirectionalLight(0xffe4c5,.24);
  dialFill.position.set(.5,2.8,3);
  dialFill.target.position.set(0,2.1,0);
  dialFill.visible=false;
  scene.add(dialFill,dialFill.target);
  const motes=new T.BufferGeometry(), moteHome=[];
  for(let i=0;i<150;i++) moteHome.push(Math.sin(i*12.9898)*.30,1.25+1.15*Math.sin(i*78.233)*Math.cos(i*3.1),.34+.26*Math.sin(i*39.425));
  motes.setAttribute('position',new T.Float32BufferAttribute(moteHome.slice(),3));
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xffd9a0,size:.0028,transparent:true,opacity:.22,
    depthWrite:false,blending:T.AdditiveBlending}));
  dust.name='Dust motes in the lamplight';
  dust.frustumCulled=false;
  scene.add(dust);
  const camera = new T.PerspectiveCamera(39, 1, .01, 130);
  const target = new T.Vector3();
  const look = (x,y,z,a,b,c) => { camera.position.set(x,y,z); camera.lookAt(target.set(a,b,c)); };
  const lookMovement=(x,y,z,a,b,c)=>look(x*movementScale,dial.y+(y-2.048)*movementScale,z*movementScale,
    a*movementScale,dial.y+(b-2.048)*movementScale,c*movementScale);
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
  let state = 'study', elapsed = 0, mechanism = 0, last = 0, paused = false;
  let audio, output, audible = false, movementView = 'trains', drag;
  let previousSource, shadowFrame = 0, frameCount = 0, frameTime = 0;
  const overview = '八日重锤机芯：左侧走时，右侧报时，中央长摆每秒释放擒纵轮。';
  function ring(partials, delay=0) {
    const start = audio.currentTime+delay;
    for (const [hz, level, decay] of partials) {
      const oscillator = audio.createOscillator(), envelope = audio.createGain();
      oscillator.frequency.value = hz;
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.exponentialRampToValueAtTime(level,start+.007);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+decay);
      oscillator.connect(envelope).connect(output);
      oscillator.start(start); oscillator.stop(start+decay);
    }
  }
  function bell(n,count) {
    if (state==='city' && movementView==='strike') caption.textContent='钟锤落下：第 '+n+' 下，共 '+count+' 下。';
    if (!audible || audio?.state !== 'running') return;
    ring([[92,.05,.09],[2140,.012,.03]]);
    ring([[157,.035,6.2],[315,.055,5.8],[379,.034,4.3],[467,.025,3.4],[634,.022,2.8],[791,.012,1.5],[1229,.009,.61]]);
  }
  function wind(train, radians) {
    const clicks=clock.wind(train,radians);
    if (!audible || audio?.state !== 'running') return;
    for(let i=0;i<Math.min(4,clicks);i++) ring([[577,.024,.055],[1351,.014,.032],[2497,.012,.019]],i*.023);
  }
  const ray=new T.Raycaster(), plane=new T.Plane(new T.Vector3(0,0,1));
  const pointer=new T.Vector2(), point=new T.Vector3(), pivot=new T.Vector3();
  function angle(event, key) {
    key.getWorldPosition(pivot);
    pointer.set(2*event.clientX/innerWidth-1,1-2*event.clientY/innerHeight);
    ray.setFromCamera(pointer,camera);
    plane.constant=-pivot.z-.089*dialScale;
    if (!ray.ray.intersectPlane(plane,point) || Math.hypot(point.x-pivot.x,point.y-pivot.y)<.012*dialScale) return;
    return Math.atan2(point.y-pivot.y,point.x-pivot.x)-Math.PI/2;
  }
  keys.forEach((button,train) => {
    const key=clock.face.keys[train];
    button.addEventListener('pointerdown', event => {
      if (state!=='wind' || drag || event.button!==0) return;
      drag={id:event.pointerId,train,angle:angle(event,key)};
      if (drag.angle!==undefined) key.rotation.z=drag.angle;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (drag?.id!==event.pointerId || drag.train!==train) return;
      const next=angle(event,key);
      if (next!==undefined) {
        if(drag.angle!==undefined) {
          const delta=drag.angle-next;
          wind(train,Math.atan2(Math.sin(delta),Math.cos(delta)));
        }
        key.rotation.z=next;
      }
      drag.angle=next;
    });
    const end=event => { if (drag?.id===event.pointerId && drag.train===train) drag=undefined; };
    for (const name of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(name,end);
    button.addEventListener('click',event => {
      if (state!=='wind' || event.detail!==0) return;
      const step=Math.PI/6;
      key.rotation.z-=step;
      wind(train,step);
    });
  });
  function showMovement(view) {
    movementView=view;
    strike.textContent=view==='strike' ? '查看整座机芯' : '演示报时';
    trunk.textContent=view==='trunk' ? '查看整座机芯' : '查看重锤与钟摆';
    trunk.setAttribute('aria-expanded',view==='trunk');
    if (state==='city') caption.textContent=view==='strike' ? '蜗形盘定报时次数，齿条落下；销轮抬起钟锤，飞扇调速。'
      : view==='trunk' ? '左侧重锤驱动走时，右侧驱动报时；长摆每秒摆向一侧。' : overview;
  }
  function show(next) {
    state = next;
    elapsed = 0;
    showMovement('trains');
    const open=next==='wind';
    drag=undefined;
    winding.hidden=!open;
    for (const key of clock.face.keys) key.visible=open;
    hood.setAttribute('aria-expanded',open);
    hood.textContent=open ? '合上钟门' : '打开钟门上弦';
    hood.hidden=next!=='study' && !open;
    enter.disabled = next === 'dive';
    enter.hidden=open;
    enter.textContent = next === 'city' ? '回到书房' : '穿过表盘';
    pause.hidden = strike.hidden = trunk.hidden = next !== 'city';
    sound.hidden=next==='dive';
    pause.textContent = paused ? '继续' : '暂停';
    caption.textContent = open ? '按住曲柄顺时针转动，观察下方对应的重锤上升。' : next === 'city' ? overview
      : next === 'dive' ? '正在穿过表盘…' : '穿过落地钟的表盘，看看一秒钟里藏着什么。';
  }
  paused = motion.matches;
  hood.addEventListener('click', () => show(state==='wind' ? 'study' : 'wind'));
  enter.addEventListener('click', () => show(state === 'city' ? 'study' : motion.matches ? 'city' : 'dive'));
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? '继续' : '暂停';
  });
  strike.addEventListener('click', () => {
    const view=movementView==='strike' ? 'trains' : 'strike';
    showMovement(view);
    if (view==='strike') {
      clock.demo(mechanism);
      paused = false;
    }
    pause.textContent = paused ? '继续' : '暂停';
  });
  trunk.addEventListener('click', () => showMovement(movementView==='trunk' ? 'trains' : 'trunk'));
  if (!window.AudioContext) sound.disabled = true;
  sound.addEventListener('click', async () => {
    if (!audible) {
      if (!audio) {
        audio = new window.AudioContext();
        output=audio.createGain();
        output.connect(audio.destination);
      }
      await audio.resume();
    }
    audible = !audible;
    output.gain.value=audible ? 1 : 0;
    sound.setAttribute('aria-pressed', audible);
    sound.textContent = audible ? '关闭钟声' : '开启钟声';
  });
  motion.addEventListener('change', () => {
    paused = motion.matches;
    pause.textContent = paused ? '继续' : '暂停';
    if (paused && state === 'dive') show('city');
  });
  function swing(door,open,angle,step) {
    const before=door.rotation.y, end=open ? angle : 0;
    door.rotation.y=motion.matches ? end : lerp(before,end,step);
    return Math.abs(before-door.rotation.y)>.001;
  }
  function render(now) {
    const dt = last ? (now-last)/1000 : 0;
    last = now;
    elapsed += dt;
    const tall = camera.aspect < .9;
    let focus;
    shutter.style.opacity = 0;
    if (state === 'dive' && elapsed >= 4.65) {
      show('city');
      if (document.activeElement === document.body) enter.focus({ preventScroll: true });
    }
    const trunkView=state==='city' && movementView==='trunk';
    const strikeView=state==='city' && movementView==='strike';
    const exterior = state === 'study' || state === 'wind' || trunkView || (state === 'dive' && elapsed < 2.32);
    keyLight.castShadow=state!=='wind';
    caseFill.visible=exterior && state!=='wind';
    dialFill.visible=state==='wind';
    const doorStep=Math.min(1,dt*10);
    const hoodMoved=swing(clock.hoodDoor,state==='wind',1.83,doorStep);
    const trunkMoved=swing(clock.trunkDoor,state==='wind' || state==='city',1.53,doorStep);
    scene.background = exterior ? studyColor : cutawayColor;
    study.visible = clock.frame.visible = clock.face.dial.visible = exterior;
    if (!paused) mechanism += Math.min(dt, .15);
    clock.update(mechanism, bell);
    const motePosition=motes.attributes.position;
    for(let i=0;i<motePosition.count;i++) motePosition.setXYZ(i,moteHome[i*3]+.03*Math.sin(mechanism*.11+i),
      moteHome[i*3+1]+.04*Math.sin(mechanism*.07+i*1.7),moteHome[i*3+2]+.03*Math.cos(mechanism*.09+i*2.3));
    motePosition.needsUpdate=true;
    if (state==='wind') {
      const x=tall ? -.055 : .025;
      look(x,1.61,Math.max(2.32,.85/camera.aspect),x,1.61,.10);
      camera.updateMatrixWorld();
      const cranks=clock.face.keys.map(key => {
        key.getWorldPosition(pivot);
        pivot.z+=.089*dialScale;
        point.copy(pivot).project(camera);
        const x=(1+point.x)*innerWidth/2;
        const y=(1-point.y)*innerHeight/2;
        pivot.y+=.069*dialScale;
        const diameter=Math.max(44,(pivot.project(camera).y-point.y)*innerHeight);
        return {x,y,diameter};
      });
      const maxWidth=Math.abs(cranks[1].x-cranks[0].x)-2;
      clock.levels().forEach((level,i) => {
        const percent=Math.round(level*100);
        if (meters[i].value!==percent) meters[i].value=percent;
        const {x,y,diameter}=cranks[i];
        const width=Math.min(diameter,Math.max(0,maxWidth));
        Object.assign(keys[i].style,{left:x+'px',top:y+'px',width:width+'px',height:diameter+'px'});
      });
    } else if (trunkView) {
      const x=tall ? -.048 : .02;
      look(x,1.23,Math.max(1.55,.70/camera.aspect),x,1.23,.03);
    } else if (exterior) {
      const q = state === 'study' ? 0 : ease(Math.min(1, elapsed / 2.32));
      look(lerp(tall ? .30 : .86, 0, q), lerp(1.43,dial.y,q), lerp(tall ? 4.37 : 3.91, dial.z+.025, q),
        lerp(tall ? 0 : -.19,0,q), lerp(1.32,dial.y,q), dial.z);
      focus = Math.max(.018, camera.position.distanceTo(target));
      if (state === 'dive') shutter.style.opacity = ease(Math.max(0,(q-.88)/.12));
    } else {
      const q = state === 'dive' ? ease((elapsed-2.32)/(4.65-2.32)) : 1;
      if (strikeView) lookMovement(.47,2.28,tall ? Math.max(1.15,.69/camera.aspect) : .85,tall ? .16 : .092,2.103,.065);
      const drift=motion.matches || state!=='city' ? 0 : Math.sin(mechanism*.21);
      if (!strikeView) lookMovement(lerp(.39,.27,q)+.05*drift, lerp(2.28,2.22,q)+.012*Math.sin(mechanism*.13)*Math.abs(drift),
        lerp(.63,Math.max(.86,1.22/camera.aspect),q),
        lerp(0,tall ? .016 : -.10,q),lerp(2.06,2.045,q),-.025);
      focus = camera.position.distanceTo(target);
      if (state === 'dive') shutter.style.opacity = Math.max(0,1-(elapsed-2.32)*2.5);
    }
    if (exterior !== previousSource || hoodMoved || trunkMoved ||
      (!compact.matches && !paused && shadowFrame++ % 6 === 0)) {
      renderer.shadowMap.needsUpdate = true;
    }
    previousSource = exterior;
    if (!exterior && strikeView && !compact.matches && optics) optics.render(scene, focus);
    else renderer.render(scene,camera);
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
