(function () {
  'use strict';
  const T = window.THREE;
  const { box, mesh, material, createLongcase } = window.ClockLongcase;
  const canvas = document.querySelector('#view');
  const caption = document.querySelector('#caption');
  const enter = document.querySelector('#enter');
  const pause = document.querySelector('#pause');
  const walk = document.querySelector('#walk');
  const pad = document.querySelector('#pad');
  const steps = ['forward','back','left','right'].map(name => document.querySelector('#go-'+name));
  const strike = document.querySelector('#strike');
  const hood = document.querySelector('#hood');
  const trunk = document.querySelector('#trunk');
  const winding = document.querySelector('#winding');
  const keys = ['#going-key','#strike-key','#chime-key'].map(id => document.querySelector(id));
  const meters = ['#going-level','#strike-level','#chime-level'].map(id => document.querySelector(id));
  const melody = document.querySelector('#melody');
  const melodyNames = ['报时：西敏寺','报时：惠廷顿','报时：圣米迦勒','报时：静音'];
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
    hood.hidden = sound.hidden = melody.hidden = true;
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
  function paint(w,h,draw,repeatX=1,repeatY=1) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.encoding=T.sRGBEncoding;
    map.anisotropy=8;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(repeatX,repeatY);
    return map;
  }
  const grain=(base,dark,light,repeatX=1,repeatY=1) => paint(512,512,(c,w,h) => {
    c.fillStyle=base; c.fillRect(0,0,w,h);
    for (let i=0;i<460;i++) {
      const x=i*197%w;
      c.strokeStyle=i%3 ? dark : light;
      c.lineWidth=.5+i%5*.45;
      c.beginPath(); c.moveTo(x,0);
      for (let y=32;y<=h;y+=32) c.lineTo(x+7*Math.sin(y*.011+i*.7)+3*Math.sin(y*.05+i),y);
      c.stroke();
    }
  },repeatX,repeatY);
  const oak=(tone,repeatX,repeatY,gloss=.3) => material(tone,0,.56,{clearcoat:gloss,clearcoatRoughness:.35,
    map:grain('#8a6240','rgba(52,30,16,.20)','rgba(214,170,116,.12)',repeatX,repeatY)});
  const wall = material(0xffffff,0,.92,{map:paint(512,512,(c,w,h) => {
    c.fillStyle='#283a2f'; c.fillRect(0,0,w,h);
    for (let row=0;row<4;row++) for (let col=0;col<4;col++) {
      const x=col*128+(row%2)*64+32, y=row*128+64;
      c.fillStyle='rgba(190,205,160,.028)';
      c.beginPath(); c.ellipse(x,y,26,44,0,0,7); c.fill();
      c.beginPath(); c.ellipse(x-34,y+30,10,24,.6,0,7); c.fill();
      c.beginPath(); c.ellipse(x+34,y+30,10,24,-.6,0,7); c.fill();
      c.fillStyle='rgba(12,26,18,.07)';
      c.beginPath(); c.ellipse(x,y,12,26,0,0,7); c.fill();
      c.beginPath(); c.arc(x,y-58,7,0,7); c.fill();
    }
    for (let i=0;i<900;i++) {
      c.fillStyle=i%2 ? 'rgba(255,255,240,.018)' : 'rgba(0,0,0,.03)';
      c.fillRect(i*89%w,i*211%h,2+i%3,1+i%2);
    }
  },9,4.5)});
  const wood = oak(0x8a5b3c,1,1);
  const woodEdge = oak(0xa87750,1,3,.45);
  const panelWood = oak(0x94623f,1,1,.5);
  const planks = [0x9a6a48,0x86573a,0xa57450].map(tone => oak(tone,1,7,.55));
  const gilt = material(0xc9a25a,.9,.42);
  const bookTones = [0x5a2a22,0x2f4438,0x27344d,0x6b4a2a,0x40202b,0x7a6a4c,0x1f2a27,0x8a3b2a]
    .map((tone,i) => material(tone,0,i%2 ? .62 : .82));
  const rug = material(0xffffff,0,.95,{map:paint(512,256,(c,w,h) => {
    c.fillStyle='#5b1f1c'; c.fillRect(0,0,w,h);
    for (const [inset,color,width] of [[8,'#c9a56a',5],[20,'#1f2c3c',10],[34,'#c9a56a',2]]) {
      c.strokeStyle=color; c.lineWidth=width; c.strokeRect(inset,inset,w-2*inset,h-2*inset);
    }
    c.fillStyle='#1f2c3c'; c.beginPath(); c.ellipse(w/2,h/2,120,64,0,0,7); c.fill();
    c.fillStyle='#c9a56a'; c.beginPath(); c.ellipse(w/2,h/2,84,40,0,0,7); c.fill();
    c.fillStyle='#5b1f1c'; c.beginPath(); c.ellipse(w/2,h/2,52,22,0,0,7); c.fill();
    for (let i=0;i<60;i++) {
      const x=56+i%15*28.5, y=52+Math.floor(i/15)*50;
      if (Math.hypot((x-w/2)/130,(y-h/2)/72)<1) continue;
      c.fillStyle=i%2 ? '#c9a56a' : '#2f4a3c';
      c.beginPath(); c.ellipse(x,y,7,4,i,0,7); c.fill();
    }
  })});
  box(study, wall, 0, 2, -.55, 8, 4, .16);
  box(study, wood, 0, .52, -.44, 8, 1.09, .08);
  for (let i = -6; i <= 5; i++) {
    box(study, woodEdge, i * .68, .55, -.39, .05, .91, .03);
    box(study, panelWood, i * .68 + .34, .56, -.395, .50, .64, .018);
    box(study, wood, i * .68 + .34, .56, -.384, .40, .54, .012);
    box(study, woodEdge, i * .68 + .34, .20, -.386, .60, .03, .022);
    box(study, woodEdge, i * .68 + .34, .92, -.386, .60, .03, .022);
  }
  for (const [y,h,d] of [[.07,.14,.07],[1.03,.035,.06],[1.075,.05,.10],[1.11,.02,.07],[3.02,.05,.05]])
    box(study, woodEdge, 0,y,-.42+d/2,8,h,d);
  for (let i = -11; i <= 11; i++) box(study, planks[(i+33)*7%3], .32*i,-.025,1,.314,.05,8);
  box(study, rug, 0,.008,.75,2.5,.013,1.30);
  for (const x of [-2.7, -1.49, 1.59, 2.8]) box(study, woodEdge, x, 1.43, -.23, .075, 2.71,.35);
  for (const x of [-2.095, 2.195]) {
    box(study, wood, x,1.43,-.40,1.17,2.71,.02);
    box(study, woodEdge, x,2.80,-.21,1.30,.07,.40);
    for (let tier = 0; tier < 5; tier++) {
      const y = .43 + tier * .47;
      box(study, wood, x,y,-.24,1.17,.044,.37);
      let left=x-.555;
      for (let i = 0; left < x+.50; i++) {
        const n=i*5+tier*11;
        const width=.036+.03*(.5+.5*Math.sin(n*1.9)), h=.20+.15*(.5+.5*Math.sin(n*2.7));
        const book=new T.Group();
        book.position.set(left+width/2,y+.024,-.21+.02*Math.sin(n));
        if (n%13===0) book.rotation.z=-.13;
        study.add(book);
        box(book, bookTones[n*3%8], 0,h/2,0,width-.004,h,.24);
        for (const band of [.16,.84]) box(book, gilt, 0,h*band,.119,width-.008,.006,.004);
        if (n%3) box(book, n%2 ? gilt : bookTones[(n+3)%8], 0,h*.62,.119,width-.012,h*.16,.004);
        left+=width+(n%13===0 ? .03 : 0);
      }
    }
  }
  const glow = material(0xfff0d2,0,.6,{emissive:0xffb766,emissiveIntensity:1.5});
  for (const side of [-1,1]) {
    const sconce=new T.Group();
    sconce.position.set(side*.64,2.02,-.47);
    study.add(sconce);
    mesh(sconce,new T.CylinderGeometry(.045,.045,.012,28),gilt,0,0,.006).rotation.x=Math.PI/2;
    box(sconce,gilt,0,-.02,.06,.012,.012,.11);
    box(sconce,gilt,0,.01,.115,.012,.07,.012);
    mesh(sconce,new T.CylinderGeometry(.028,.05,.075,24,1,true),glow,0,.085,.115);
    const lamp=new T.PointLight(0xffc48a,.5,3.4,2);
    lamp.position.set(0,.09,.2);
    sconce.add(lamp);
    const picture=new T.Group();
    picture.position.set(side*1.06,1.80,-.465);
    study.add(picture);
    box(picture,gilt,0,0,.012,.44,.56,.024);
    box(picture,woodEdge,0,0,.02,.40,.52,.014);
    mesh(picture,new T.PlaneGeometry(.35,.47),material(0xffffff,0,.7,{map:paint(256,340,(c,w,h) => {
      for (let y=0;y<h;y+=4) {
        const t=y/h;
        c.fillStyle='rgb('+Math.round(92+90*t)+','+Math.round(108+60*t)+','+Math.round(120-10*t)+')';
        c.fillRect(0,y,w,4);
      }
      c.fillStyle='#394a3a'; c.beginPath(); c.ellipse(side>0 ? 60 : 190,h*.80,170,70,0,0,7); c.fill();
      c.fillStyle='#253226'; c.beginPath(); c.ellipse(side>0 ? 210 : 40,h*.92,170,60,0,0,7); c.fill();
      for (let i=0;i<5;i++) { c.fillStyle='rgba(28,38,27,.8)'; c.beginPath(); c.ellipse((side>0 ? 52 : 168)+i*9,h*.60-i%2*8,13,22+i%3*5,0,0,7); c.fill(); }
      c.fillStyle='rgba(255,226,170,.5)'; c.beginPath(); c.arc(side>0 ? 180 : 76,h*.36,9,0,7); c.fill();
    })}),0,0,.028,false);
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
  const orbit=new T.Vector3();
  // Frame a point of the movement (in movement units) from a direction, far enough to hold `span` units across.
  function lookMovement(at,direction,span,drift=0) {
    const distance=span/(Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));
    orbit.set(...direction).normalize().multiplyScalar(distance).add(target.set(...at));
    orbit.x+=drift;
    camera.position.copy(clock.movement.localToWorld(orbit));
    camera.lookAt(clock.movement.localToWorld(target.set(...at)));
  }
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
  const walker={x:-1.7,z:.38,yaw:Math.PI/2,pitch:.2}, held=new Set();
  const walkKeys={ArrowUp:'forward',w:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',ArrowRight:'right',
    a:'strafeLeft',d:'strafeRight'};
  const eye=.046;
  let gaze;
  function walkable(x,z) {
    return Math.abs(x)<1.98 && z>-.72 && z<.74 && !clock.townBlocks.some(([bx,bz,w,d]) => Math.abs(x-bx)<w && Math.abs(z-bz)<d);
  }
  function stroll(dt) {
    const axis=(a,b) => (held.has(a) ? 1 : 0)-(held.has(b) ? 1 : 0);
    walker.yaw+=1.7*dt*axis('right','left');
    const ahead=.32*dt*axis('forward','back'), aside=.24*dt*axis('strafeRight','strafeLeft');
    const sin=Math.sin(walker.yaw), cos=Math.cos(walker.yaw);
    const x=walker.x+sin*ahead+cos*aside, z=walker.z-cos*ahead+sin*aside;
    if (walkable(x,walker.z)) walker.x=x;
    if (walkable(walker.x,z)) walker.z=z;
  }
  for (const [type,down] of [['keydown',true],['keyup',false]]) document.addEventListener(type, event => {
    const move=walkKeys[event.key.length===1 ? event.key.toLowerCase() : event.key];
    if (state!=='walk' || !move) return;
    event.preventDefault();
    held[down ? 'add' : 'delete'](move);
  });
  steps.forEach((button,i) => {
    const move=['forward','back','left','right'][i];
    button.addEventListener('pointerdown', event => { event.preventDefault(); held.add(move); });
    for (const name of ['pointerup','pointercancel','pointerleave']) button.addEventListener(name, () => held.delete(move));
    button.addEventListener('click', event => {
      if (event.detail) return;
      held.add(move);
      setTimeout(() => held.delete(move),320);
    });
  });
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown', event => { if (state==='walk') gaze={id:event.pointerId,x:event.clientX,y:event.clientY}; });
  canvas.addEventListener('pointermove', event => {
    if (gaze?.id!==event.pointerId) return;
    walker.yaw+=(event.clientX-gaze.x)*.005;
    walker.pitch=Math.max(-.5,Math.min(1.25,walker.pitch-(event.clientY-gaze.y)*.005));
    gaze.x=event.clientX; gaze.y=event.clientY;
  });
  for (const name of ['pointerup','pointercancel','pointerleave']) canvas.addEventListener(name, () => { gaze=undefined; });
  const overview = '八日三锤管钟机芯（W-1171 式）：左报时、中走时、右音乐；上方滚筒拨动九把音锤，铜管挂在后面。';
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
  function bell(e) {
    if (state==='city' && movementView==='strike') caption.textContent=e.kind==='strike'
      ? '整点：低音管敲第 '+e.n+' 下，共 '+e.count+' 下。'
      : e.tune+' · 第 '+e.quarter+' 刻 · 第 '+e.n+'/'+e.total+' 音（第 '+e.tube+' 号管）';
    if (!audible || audio?.state !== 'running') return;
    // A struck tube: free-bar partials over the strike note, with a short leather-faced knock.
    const f=clock.tubeHz[e.tube], loud=e.kind==='strike' ? 1.25 : 1;
    ring([[f*12,.004*loud,.025],[180,.02,.05]]);
    ring([[f*.5,.006*loud,3.4],[f,.045*loud,7.5],[f*2,.02*loud,4.6],[f*2.76,.014*loud,3.1],[f*5.4,.007*loud,1.5],[f*8.93,.003*loud,.6]]);
  }
  function wind(train, radians) {
    const clicks=clock.wind(train,radians);
    if (radians>0 && clock.levels()[train]>=1) caption.textContent=['走时','报时','音乐'][train]+'已经上满：重锤到顶，棘轮挡住了曲柄。';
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
    if (state==='city') caption.textContent=view==='strike' ? '音乐滚筒的销钉依次抬起音锤；整点奏完四段后，蜗形盘定次数，低音管敲点。'
      : view==='trunk' ? '三枚重锤：左报时、中走时、右音乐；竖琴摆标称摆长 114 cm，每秒摆向一侧。' : overview;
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
    enter.hidden=open || next==='walk';
    const walking=next==='walk';
    walk.hidden=next!=='city' && !walking;
    walk.textContent=walking ? '离开步行模式' : '步行进入微观世界';
    pad.hidden=!walking;
    held.clear();
    gaze=undefined;
    if (walking) Object.assign(walker,{x:-1.7,z:.38,yaw:Math.PI/2,pitch:.2});
    clock.town.visible=walking;
    Object.assign(camera,walking ? {fov:64,near:.0003,far:14} : {fov:39,near:.01,far:130});
    camera.updateProjectionMatrix();
    enter.textContent = next === 'city' ? '回到书房' : '穿过表盘';
    pause.hidden = strike.hidden = trunk.hidden = next !== 'city';
    sound.hidden=melody.hidden=next==='dive';
    pause.textContent = paused ? '继续' : '暂停';
    caption.textContent = open ? '三个上弦孔：左报时、中走时、右音乐。按住曲柄顺时针转动，观察对应的重锤上升。'
      : walking ? '步行模式：方向键或 W A S D 行走，拖动画面环顾。抬头看，齿轮就在屋顶上方转动。' : next === 'city' ? overview
      : next === 'dive' ? '正在穿过表盘…' : '柏林式月相管钟：穿过表盘，看看一秒钟里藏着什么。';
  }
  paused = motion.matches;
  hood.addEventListener('click', () => show(state==='wind' ? 'study' : 'wind'));
  enter.addEventListener('click', () => show(state === 'city' ? 'study' : motion.matches ? 'city' : 'dive'));
  walk.addEventListener('click', () => show(state==='walk' ? 'city' : 'walk'));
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
  let chimeSetting = 0;
  melody.addEventListener('click', () => {
    chimeSetting = (chimeSetting+1) % melodyNames.length;
    if (chimeSetting < 3) clock.select(chimeSetting);
    clock.silence(chimeSetting === 3);
    melody.textContent = melodyNames[chimeSetting];
    melody.setAttribute('aria-pressed', chimeSetting === 3);
  });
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
    const trunkMoved=swing(clock.trunkDoor,state==='wind' || state==='city' || state==='walk',1.53,doorStep);
    scene.background = exterior ? studyColor : cutawayColor;
    study.visible = clock.frame.visible = clock.face.dial.visible = exterior;
    if (!paused) mechanism += Math.min(dt, .15);
    clock.update(mechanism, bell);
    const motePosition=motes.attributes.position;
    for(let i=0;i<motePosition.count;i++) motePosition.setXYZ(i,moteHome[i*3]+.03*Math.sin(mechanism*.11+i),
      moteHome[i*3+1]+.04*Math.sin(mechanism*.07+i*1.7),moteHome[i*3+2]+.03*Math.cos(mechanism*.09+i*2.3));
    motePosition.needsUpdate=true;
    if (state==='wind') {
      const x=tall ? -.03 : .03;
      look(x,1.40,Math.max(2.3,.92/camera.aspect),x,1.40,.10);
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
      const xs=cranks.map(c=>c.x).sort((a,b)=>a-b);
      const maxWidth=Math.min(xs[1]-xs[0],xs[2]-xs[1])-2;
      clock.levels().forEach((level,i) => {
        const percent=Math.round(level*100);
        if (meters[i].value!==percent) meters[i].value=percent;
        const {x,y,diameter}=cranks[i];
        const width=Math.min(diameter,Math.max(0,maxWidth));
        Object.assign(keys[i].style,{left:x+'px',top:y+'px',width:width+'px',height:diameter+'px'});
      });
    } else if (state==='walk') {
      stroll(Math.min(dt,.1));
      const cos=Math.cos(walker.pitch);
      camera.position.copy(clock.town.localToWorld(point.set(walker.x,eye,walker.z)));
      camera.lookAt(clock.town.localToWorld(target.set(walker.x+Math.sin(walker.yaw)*cos,eye+Math.sin(walker.pitch),
        walker.z-Math.cos(walker.yaw)*cos)));
    } else if (trunkView) {
      const x=tall ? -.03 : .02;
      look(x,.98,Math.max(1.75,.86/camera.aspect),x,.98,.03);
    } else if (exterior) {
      const q = state === 'study' ? 0 : ease(Math.min(1, elapsed / 2.32));
      look(lerp(tall ? .28 : .80, 0, q), lerp(1.30,dial.y,q), lerp(tall ? 3.95 : 3.55, dial.z+.025, q),
        lerp(tall ? 0 : -.17,0,q), lerp(1.12,dial.y,q), dial.z);
      focus = Math.max(.018, camera.position.distanceTo(target));
      if (state === 'dive') shutter.style.opacity = ease(Math.max(0,(q-.88)/.12));
    } else {
      const q = state === 'dive' ? ease((elapsed-2.32)/(4.65-2.32)) : 1;
      const drift=motion.matches || state!=='city' ? 0 : Math.sin(mechanism*.21);
      if (strikeView) lookMovement([0,1.75,-1.1],[.28,.62,1],3.7);
      else lookMovement([0,lerp(0,.55,q),0],[lerp(0,.12,q),lerp(0,.10,q),1],lerp(.9,3.9,q),.9*drift);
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
