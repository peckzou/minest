import { makeFigure, crown } from './transmission-rig.js';
import { split, screenPoint, revealHeight } from './transmission-layout.js';

const T=window.THREE, H=window.HOLO;
const $=id=>document.getElementById(id);
const canvas=$('signal');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const vec=(x,y,z)=>new T.Vector3(x,y,z);

function receiver() {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  renderer.autoClear=false;
  const scene=new T.Scene(), base=new T.Group(), figure=makeFigure(T);
  scene.add(base); base.add(figure.root);
  const key=new T.DirectionalLight(0xd9f2ff,1.55); key.position.set(-3,5,4); scene.add(key);
  scene.add(new T.HemisphereLight(0x96b7c7,0x243544,1.15));

  const metal=new T.MeshStandardMaterial({color:0x394a52,metalness:.42,roughness:.45});
  const graphite=new T.MeshStandardMaterial({color:0x182832,metalness:.36,roughness:.44});
  const brass=new T.MeshStandardMaterial({color:0xb89c74,metalness:.50,roughness:.50});
  const lumen=new T.MeshBasicMaterial({color:0x99eaff});
  function puck(top,bottom,height,y,mat) {
    const disc=new T.Mesh(new T.CylinderGeometry(top,bottom,height,64),mat);
    disc.position.y=y; base.add(disc); return disc;
  }
  puck(.89,.81,.095,-.056,graphite);
  puck(.85,.89,.038,.008,metal);
  puck(.68,.72,.065,.05,graphite);
  puck(.56,.62,.025,.092,brass);
  puck(.55,.55,.02,.108,graphite);
  const emitters=new T.InstancedMesh(new T.BoxGeometry(.073,.025,.10),metal,32);
  const stylus=new T.Object3D();
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16;
    stylus.position.set(.785*Math.sin(a),.039,.785*Math.cos(a));
    stylus.rotation.y=a; stylus.updateMatrix();
    emitters.setMatrixAt(i,stylus.matrix);
  }
  base.add(emitters);
  for (const r of [.53,.62]) {
    const light=new T.Mesh(new T.TorusGeometry(r,.009,6,72),lumen);
    light.rotation.x=Math.PI/2; light.position.y=.12; base.add(light);
  }
  const ring=H.ringMesh(), beam=H.beamMesh(), dust=H.particles(64);
  ring.position.y=.126; ring.scale.setScalar(.49);
  beam.scale.set(.62,.88,.62); beam.position.y=dust.position.y=.13;
  base.add(ring,beam,dust);
  const cams={upper:new T.PerspectiveCamera(),lower:new T.PerspectiveCamera(),flat:new T.PerspectiveCamera(30,1,.1,100)};
  let w,h,panels,folded=true;
  // Adopt the user's fold calibration from the current gallery without modifying its settings.
  let cal={};
  try { cal=JSON.parse(localStorage.getItem('minest.hologram2.v1'))||{}; } catch {}
  const finite=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):fallback;
  function layout() {
    w=canvas.clientWidth; h=canvas.clientHeight;
    if (!w || !h) return;
    let segments;
    try { segments=window.viewport?.segments || window.visualViewport?.segments || window.getWindowSegments?.(); } catch {}
    panels=split(h,segments,finite(cal.crease,.3,.7,.5));
    document.documentElement.style.setProperty('--horizon',`${panels.upper}px`);
    document.documentElement.style.setProperty('--deck-top',`${panels.lower}px`);
    document.body.classList.toggle('flat',!folded);
    $('layout').setAttribute('aria-pressed',String(folded));
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
    renderer.setSize(w,h,false);
    if (folded) {
      const units=Math.max(3.6/w,3.14/panels.upper,2.8/(h-panels.lower));
      const hw=w*units*.5, up=panels.upper*units, lo=(h-panels.lower)*units;
      const phi=Math.PI*(1-finite(cal.angle,70,180,90)/180);
      const e=finite(cal.elev,15,75,31)*Math.PI/180;
      const distance=Math.max(8,2390*units), eye=vec(0,distance*Math.sin(e),distance*Math.cos(e));
      H.offAxis(cams.upper,vec(-hw,0,0),vec(hw,0,0),vec(-hw,up*Math.sin(phi),-up*Math.cos(phi)),eye);
      H.offAxis(cams.lower,vec(-hw,0,lo),vec(hw,0,lo),vec(-hw,0,0),eye);
      base.position.z=Math.min(.99,lo*.32);
    } else {
      base.position.z=0;
      const cam=cams.flat;
      cam.aspect=w/h; cam.position.set(0,2.05,Math.max(7.55,4.1/cam.aspect));
      cam.lookAt(0,1.42,0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    }
  }
  layout();
  window.addEventListener('resize',layout);
  window.visualViewport?.addEventListener('resize',layout);
  navigator.devicePosture?.addEventListener('change',layout);
  $('layout').onclick=()=>{folded=!folded;layout();};

  let age=0,t=0,turn=-.16,desiredTurn=turn,aim=0,strength=0,held=false;
  let pulseAge=Infinity, responseAge=Infinity, locked=false;
  let gesture=null;
  const ray=new T.Raycaster();
  function pointer(e) {
    const rect=canvas.getBoundingClientRect();
    return screenPoint(e.clientX-rect.left,e.clientY-rect.top,w,h,panels,folded);
  }
  function contact(ndc) {
    ray.setFromCamera(ndc,cams[ndc.view]);
    return ray.intersectObject(figure.root,true).find(hit=>hit.point.y<=figure.shared.ceiling.value);
  }
  function respond(point) {
    figure.shared.contact.value.copy(point);
    aim=Math.max(-1,Math.min(1,point.x*2.2)); responseAge=pulseAge=0;
    $('status').textContent='收到呼叫';
  }
  function call() {
    // Keyboard/button equivalent: summon the fully assembled figure without waiting.
    age=Math.max(age,2.4); respond(base.localToWorld(vec(.32,1.95,.16)));
  }
  function replay() {
    age=0; responseAge=pulseAge=Infinity; held=false; locked=false;
    $('status').textContent='接收传讯';
  }
  $('respond').onclick=call;
  $('replay').onclick=replay;
  canvas.addEventListener('pointerdown',e=>{
    if(gesture || (e.pointerType==='mouse' && e.button!==0)) return;
    const ndc=pointer(e);
    if (!ndc) return;
    const hit=contact(ndc);
    gesture={id:e.pointerId,x:e.clientX,initial:turn};
    canvas.setPointerCapture(e.pointerId);
    if(hit) {held=true;respond(hit.point);}
  });
  canvas.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId) return;
    desiredTurn=gesture.initial+(e.clientX-gesture.x)*Math.PI*2/w;
    if(held) aim=Math.max(-1,Math.min(1,2*e.clientX/w-1));
  });
  function release(e) {
    if(gesture?.id===e.pointerId) {gesture=null;held=false;}
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,release);
  canvas.addEventListener('keydown',e=>{
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') { e.preventDefault(); desiredTurn+=(e.key==='ArrowLeft'?-1:1)*Math.PI/8; }
  });
  canvas.tabIndex=0;
  let frame=0,prev=null,lost=false,inPage=true;
  function draw(now) {
    const dt=prev===null?0:Math.min((now-prev)/1000,.1);
    prev=now; age+=dt; responseAge+=dt; pulseAge+=dt;
    const gentle=reduce.matches;
    if(!gentle) t+=dt;
    turn+=(desiredTurn-turn)*(gesture || gentle?1:1-Math.exp(-dt*18));
    strength+=((held||responseAge<1.3?1:0)-strength)*(gentle?1:1-Math.exp(-dt*6));
    const top=revealHeight(age,gentle,crown);
    figure.shared.ceiling.value=top;
    figure.shared.time.value=t;
    figure.shared.pulse.value=gentle || pulseAge>=.85?-1:pulseAge/.85;
    figure.pose(t,strength,aim,turn);
    if (top>=crown && (!locked || (!held && responseAge>=1.6 && $('status').textContent==='收到呼叫'))) {
      if (!held && responseAge>=1.6) $('status').textContent='信号已锁定';
      locked=true;
    }
    H.shared.uTime.value=t;
    H.shared.uPower.value=.72+.28*strength;
    dust.visible=!gentle;
    renderer.setScissorTest(false); renderer.clear();
    function paint(camera,y,height) {
      renderer.setViewport(0,y,w,height); renderer.setScissor(0,y,w,height);
      H.shared.uViewH.value=height*renderer.getPixelRatio(); renderer.render(scene,camera);
    }
    if(folded) {
      renderer.setScissorTest(true);
      paint(cams.upper,h-panels.upper,panels.upper);
      paint(cams.lower,0,h-panels.lower);
    } else paint(cams.flat,0,h);
    frame=requestAnimationFrame(draw);
  }
  function schedule() {
    cancelAnimationFrame(frame); prev=null; gesture=null;held=false;
    if(inPage && !document.hidden && !lost) frame=requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pagehide',()=>{inPage=false;schedule();});
  window.addEventListener('pageshow',()=>{inPage=true;schedule();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;schedule();$('fault').hidden=false;});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;$('fault').hidden=true;layout();schedule();});
  schedule();
}

try { receiver(); } catch (error) {
  console.error('Holocomm:',error);
  $('fault').hidden=false;
  document.querySelector('nav').hidden=true;
}
