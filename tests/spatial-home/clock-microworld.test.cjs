'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const T = require('../../vendor/three.min.js');

const root = path.resolve(__dirname, '../..');
const source = file => fs.readFileSync(path.join(root, 'clock-microworld-2', file), 'utf8');
const html = source('index.html');
for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
  assert.ok(fs.existsSync(path.resolve(root, 'clock-microworld-2', src)), src);
}
assert.match(html, /<script src="longcase\.js"/);
assert.match(html, /id="sound"[^>]*aria-pressed="false"/);

const ctx = {
  fillRect() {}, strokeRect() {}, beginPath() {}, arc() {}, ellipse() {}, moveTo() {}, lineTo() {},
  stroke() {}, fill() {}, fillText() {}, putImageData() {},
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w*h*4) }),
  createRadialGradient: () => ({ addColorStop() {} })
};
const window = { THREE: T };
vm.runInNewContext(source('longcase.js'), { window, document: { createElement: () => ({ getContext: () => ctx }) } });
const scene = new T.Scene();
const clock = window.ClockLongcase.createLongcase(scene);
const node = name => {
  const item = scene.getObjectByName(name);
  assert.ok(item, name);
  return item;
};
for (const name of ['Figured mahogany longcase','Solid rear movement plate','Cutaway front plate bearings',
  'Cable pulley and driving weight','Winding square','Engraved maker’s plate','Recoil anchor and crutch',
  '12-step hour snail','Pivoted rack hook','Warning and locking lever','Gathering pallet','Cast bronze strike bell',
  'Miniature houses on the seatboard']) node(name);
const escape = node('Going • escape wheel');
const third = node('Going • third wheel');
const center = node('Going • centre wheel');
const great = node('Going • great wheel and cable drum');
const strikeGreat = node('Strike • great wheel and cable drum');
const pin = node('Strike • pin wheel');
const pallet = node('Strike • pallet wheel');
const warning = node('Strike • warning wheel');
const fly = node('Strike • fan fly');
const hammer = node('Hammer and pin-lift tail');
const rack = node('Falling rack and tail');
const pendulum = node('Seconds pendulum and suspension spring');
const phase = part => part.rotation.z;
const near = (actual, expected) => assert.ok(Math.abs(actual-expected) < 1e-8, `${actual} ≈ ${expected}`);
let teeth = 0, leaves = 0, pillars = 0;
clock.movement.traverse(item => {
  if (item.name.startsWith('Crossed wheel')) teeth++;
  if (item.name.startsWith('Hardened pinion')) leaves++;
  if (item.name==='Turned baluster pillar') pillars++;
});
assert.equal(teeth, 10, 'crossed wheels across going, strike and motion work');
assert.equal(leaves, 9, 'a visible pinion for each gear mesh');
assert.equal(pillars,5);
node('Bell standard fixed to the rear plate');
for (const [wheel,pinion,teeth,leaves,module] of [
  [great,center,96,12,.018], [center,third,64,8,.018], [third,escape,60,8,.018],
  [strikeGreat,pin,84,12,.01575]
]) {
  assert.ok(wheel.getObjectByName('Crossed wheel • '+teeth+' teeth'));
  assert.ok(pinion.getObjectByName('Hardened pinion • '+leaves+' leaves'));
  near(wheel.position.distanceTo(pinion.position),(teeth+leaves)*module/2);
}
const blows = [];
const update = time => clock.update(time, (blow, hour) => blows.push([blow, hour]));
assert.equal(update(0).phase, 'locked');
const startSecondsAngle = phase(clock.face.seconds);
near(startSecondsAngle,-2*Math.PI*54/60);
const startDate = clock.face.date.offset.y;
update(.5);
assert.ok(phase(pendulum)>0);
update(1.5);
assert.ok(phase(pendulum)<0);
near(phase(third),-phase(escape)*8/60);
near(phase(center),-phase(third)*8/64);
near(phase(great),-phase(center)*12/96);
near(phase(clock.face.seconds)-startSecondsAngle,phase(escape));
near(phase(clock.face.hour),phase(clock.face.minute)/12);

assert.equal(update(5.5).phase,'warning');
assert.ok(phase(pin) < 0);
near(phase(hammer),0);
assert.equal(blows.length,0);
update(6);
near(phase(clock.face.seconds),-2*Math.PI);
assert.equal(update(6.02).count,3,'the 03:00 hourly release sets a three-tooth rack drop');
const drop = phase(rack);
assert.ok(drop < 0);
update(6+.53*1.18);
assert.ok(phase(hammer)<-.3,'a pin lifts the tail before the blow');
near(phase(rack),drop);
near(phase(strikeGreat),-phase(pin)*12/84);
near(phase(pallet),-phase(pin)*8);
near(phase(warning),-phase(pallet)*44/8);
near(phase(fly),-phase(warning)*36/8);
clock.demo(6.8);
clock.demo(6.81);
update(6+.71*1.18);
assert.deepEqual(blows,[[1,3]],'one blow at impact; triggering again cannot restart a run');
near(phase(hammer),0);
near(phase(rack),drop);
update(6+1.02*1.18);
near(phase(rack),drop*2/3);
assert.equal(update(10).phase,'warning','a requested demo starts after the hourly strike locks');
assert.deepEqual(blows,[[1,3],[2,3],[3,3]]);
update(14);
assert.deepEqual(blows.slice(3),[[1,3],[2,3],[3,3]],'one full demo follows, without duplicate requests');
const lockedPin = phase(pin);
assert.equal(update(15).phase,'locked');
near(phase(rack),0);
near(phase(pin),lockedPin);
clock.demo(15);
assert.equal(update(15.4).count,3,'the demo repeats the displayed hour');
update(20);
assert.deepEqual(blows.slice(6),[[1,3],[2,3],[3,3]]);
update(60);
near(phase(escape),-2*Math.PI);
assert.equal(update(3605.45).count,4);
update(3612);
assert.deepEqual(blows.slice(9),[[1,4],[2,4],[3,4],[4,4]]);
assert.equal(update(9*3600+6.4).count,12,'noon strikes twelve, not zero');

const beforeHour = window.ClockLongcase.createLongcase(new T.Scene());
const warningDemo = [];
assert.equal(beforeHour.update(5.5).phase,'warning');
beforeHour.demo(5.5);
beforeHour.update(15,(...blow)=>warningDemo.push(blow));
assert.deepEqual(warningDemo,[[1,3],[2,3],[3,3],[1,3],[2,3],[3,3]],
  'a demo queued before the hour chimes the displayed hour when it starts');

const windingScene = new T.Scene();
const windingClock = window.ClockLongcase.createLongcase(windingScene);
const weights = [];
windingScene.traverse(item => { if (item.name==='Cable pulley and driving weight') weights.push(item); });
windingClock.update(0);
const initial = windingClock.levels();
const low = weights.map(weight=>weight.position.y);
assert.equal(windingClock.wind(0,-Math.PI),0,'reversing the crank does not wind the ratchet');
assert.equal(windingClock.wind(0,2*Math.PI),24);
near(windingClock.levels()[0],initial[0]+1/24);
near(windingClock.levels()[1],initial[1]);
assert.equal(windingClock.wind(1,Math.PI),12);
windingClock.update(0);
assert.ok(weights.every((weight,i)=>weight.position.y>low[i]),'winding each train raises its own weight');
const exhausted=9*8*3600;
const lastBlows=[];
assert.equal(windingClock.update(exhausted,(...blow)=>lastBlows.push(blow)).phase,'stalled');
near(windingClock.levels()[0],0);
near(windingClock.levels()[1],0);
const hand=phase(windingClock.face.minute);
const wornPendulum=windingScene.getObjectByName('Seconds pendulum and suspension spring');
const stalledPin=windingScene.getObjectByName('Strike • pin wheel');
const stoppedPin=phase(stalledPin), delivered=lastBlows.length;
windingClock.update(exhausted+.5,(...blow)=>lastBlows.push(blow));
const residual=Math.abs(phase(wornPendulum));
assert.ok(residual>0);
windingClock.update(exhausted+8.5,(...blow)=>lastBlows.push(blow));
assert.ok(Math.abs(phase(wornPendulum))<residual*.04,'unpowered pendulum coasts to rest');
near(phase(windingClock.face.minute),hand);
near(phase(stalledPin),stoppedPin);
assert.equal(lastBlows.length,delivered);
windingClock.wind(1,2*Math.PI);
assert.notEqual(windingClock.update(exhausted+9).phase,'stalled');
near(phase(windingClock.face.minute),hand);
windingClock.wind(0,2*Math.PI*40);
near(windingClock.levels()[0],1);
windingClock.update(exhausted+10);
assert.notEqual(phase(windingClock.face.minute),hand);

const snail = node('12-step hour snail');
const shoe = node('Rack tail contact shoe');
const probe = new T.Raycaster();
snail.children[0].material.side = T.DoubleSide;
for (let hour = 13; hour <= 24; hour++) {
  const state = clock.update((hour-3)*3600+6);
  assert.equal(state.count, hour%12 || 12);
  scene.updateMatrixWorld();
  const tip = snail.worldToLocal(shoe.getWorldPosition(new T.Vector3()));
  const origin = snail.localToWorld(new T.Vector3(0,0,tip.z));
  const radial = tip.clone().setZ(0);
  probe.set(origin,radial.clone().normalize().transformDirection(snail.matrixWorld));
  const edge = probe.intersectObject(snail.children[0])[0];
  assert.ok(edge,'cam edge at hour '+hour);
  const clearance=radial.length()-edge.distance/clock.movement.scale.x-shoe.geometry.parameters.radius;
  assert.ok(Math.abs(clearance)<.001,'rack shoe touches the snail at hour '+hour+': '+clearance);
}
assert.notEqual(clock.face.date.offset.y,startDate,'the calendar advances at midnight');

vm.runInNewContext(source('optics.js'), { window });
const draws = [];
const renderer = {
  getDrawingBufferSize: size => size.set(1441, 901),
  setRenderTarget(target) { this.target = target; },
  render(scene) { draws.push({ target: this.target, material: scene.children[0].material }); }
};
const optics = window.ClockOptics(renderer, new T.PerspectiveCamera(39, 1, .01, 130));
optics.resize();
optics.render(new T.Scene().add(new T.Object3D()), 6.5);
const [sharp, seed, bloomX, bloomY, blurX, blurY, composite] = draws;
const uniforms = draw => draw.material.uniforms;
for (const draw of [seed, bloomX, bloomY]) assert.deepEqual([draw.target.width, draw.target.height], [361, 226]);
for (const draw of [blurX, blurY]) {
  assert.deepEqual([draw.target.width, draw.target.height], [721, 451]);
  assert.equal(uniforms(draw).depth.value, sharp.target.depthTexture);
  assert.equal(uniforms(draw).focus.value, 6.5);
}
for (const [from, to] of [[sharp, seed], [seed, bloomX], [bloomX, bloomY], [sharp, blurX], [blurX, blurY]]) {
  assert.equal(uniforms(to).image.value, from.target.texture);
}
for (const [horizontal, vertical] of [[blurX, blurY], [bloomX, bloomY]]) {
  assert.deepEqual(uniforms(horizontal).axis.value.toArray(), [1, 0]);
  assert.deepEqual(uniforms(vertical).axis.value.toArray(), [0, 1]);
}
assert.equal(composite.target, null);
assert.equal(uniforms(composite).image.value, sharp.target.texture);
assert.equal(uniforms(composite).bokeh.value, blurY.target.texture);
assert.equal(uniforms(composite).glow.value, bloomY.target.texture);
assert.equal(renderer.toneMapping, T.ACESFilmicToneMapping);
console.log('clock micro-world: longcase, trued gear ratios, warning/lift/impact/gather/lock sequence and hourly counts checked');
console.log('clock optics: horizontal/vertical DOF and bloom use reduced targets; composite retains the sharp image');

const controls = new Map();
const reducedMotion = { matches: true, addEventListener() {} };
let frame, renderedScene, renderedCamera;
const browserThree = { ...T, PMREMGenerator: class {
  fromScene() { return { texture: null }; }
  dispose() {}
}, WebGLRenderer: class {
  shadowMap = {};
  capabilities = {};
  setPixelRatio() {}
  setSize() {}
  render(scene, camera) {
    renderedScene = scene;
    renderedCamera = camera;
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
  }
} };
const browser = {
  window: { THREE: browserThree, matchMedia: () => reducedMotion,
    addEventListener(type,handler) { this[type]=handler; } },
  document: { createElement: () => ({ getContext: () => ctx }), addEventListener() {},
    querySelector(id) {
      if (!controls.has(id)) controls.set(id,{ style: {}, addEventListener(type, handler) { this[type] = handler; },
        setAttribute() {}, setPointerCapture(id) { this.captured=id; } });
      return controls.get(id);
    }
  },
  innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
  requestAnimationFrame(callback) { frame = callback; }
};
vm.createContext(browser);
vm.runInContext(source('longcase.js'), browser);
vm.runInContext(source('scene.js'), browser);
frame(1000);
const trunkDoor=renderedScene.getObjectByName('Hinged trunk door');
const bob=renderedScene.getObjectByName('Pendulum bob');
const windingWeights=[];
renderedScene.traverse(item => {
  if (item.name==='Cable pulley and driving weight') windingWeights.push(item);
});
function checkTrunkFraming() {
  for (const part of [bob,...windingWeights.map(weight=>weight.children[3])]) {
    const world=part.getWorldPosition(new T.Vector3());
    const projected=world.clone().project(renderedCamera);
    assert.ok(Math.abs(projected.x)<1 && Math.abs(projected.y)<1,part.name+' framed');
    const direction=world.clone().sub(renderedCamera.position);
    const sight=new T.Raycaster(renderedCamera.position,direction.clone().normalize(),0,direction.length());
    assert.equal(sight.intersectObject(trunkDoor,true).length,0,'open trunk door does not obscure the mechanism');
  }
}
assert.equal(trunkDoor.rotation.y,0);
controls.get('#hood').click();
frame(1050);
assert.equal(controls.get('#winding').hidden,false);
assert.ok(renderedScene.getObjectByName('Hinged glazed hood door').rotation.y>1.5);
assert.ok(trunkDoor.rotation.y>1.5);
checkTrunkFraming();
for (const [i,train] of ['going','strike'].entries()) {
  const crank=controls.get('#'+train+'-key'), meter=controls.get('#'+train+'-level');
  const x=parseFloat(crank.style.left), y=parseFloat(crank.style.top), r=parseFloat(crank.style.width)*.39;
  const before=meter.value;
  const weightBefore=windingWeights[i].position.y;
  assert.ok(x-r>0 && x+r<browser.innerWidth && y-r>0 && y+r<browser.innerHeight);
  const event=(a,id=i+1)=>({pointerId:id,button:0,clientX:x+r*Math.sin(a),clientY:y-r*Math.cos(a)});
  crank.pointerdown(event(0));
  assert.equal(crank.captured,i+1);
  for(let j=1;j<=16;j++) crank.pointermove(event(j*Math.PI/8));
  crank.pointercancel(event(0));
  for(let j=1;j<=16;j++) crank.pointermove(event(j*Math.PI/8));
  frame(1060+i*10);
  assert.equal(meter.value,Math.round((9-i)/24*100),'only the active, captured drag winds the train');
  assert.ok(meter.value>before);
  assert.ok(windingWeights[i].position.y>weightBefore);
}
controls.get('#hood').click();
assert.equal(controls.get('#winding').hidden,true);
controls.get('#enter').click();
frame(1150);
assert.equal(controls.get('#pause').textContent,'继续','reduced motion starts paused');
controls.get('#trunk').click();
frame(1175);
assert.ok(trunkDoor.parent.visible && trunkDoor.rotation.y>1.5);
checkTrunkFraming();
controls.get('#trunk').click();
frame(1200);
assert.equal(trunkDoor.parent.visible,false,'trunk close-up returns to the trains');
controls.get('#strike').click();
frame(1300);
assert.equal(controls.get('#pause').textContent,'暂停','explicit demo starts the mechanism');
assert.ok(renderedScene.getObjectByName('Strike • pin wheel').rotation.z < 0,'strike advances without pressing resume');
const hammerHead = renderedScene.getObjectByName('Hammer and pin-lift tail').children.at(-1);
const vertices = hammerHead.geometry.getAttribute('position');
const vertex = new T.Vector3();
for (let step = 1; step <= 19; step++) {
  frame(1300 + step*150);
  for (let i = 0; i < vertices.count; i++) {
    vertex.fromBufferAttribute(vertices,i).applyMatrix4(hammerHead.matrixWorld).project(renderedCamera);
    assert.ok(Math.abs(vertex.x)<.98 && Math.abs(vertex.y)<.98,'hammer head stays inside a 390 × 844 frame');
  }
}
controls.get('#enter').click();
controls.get('#hood').click();
for (const [i,[w,h]] of [[844,390],[740,360],[667,375],[390,844],[360,640]].entries()) {
  browser.innerWidth=w;
  browser.innerHeight=h;
  browser.window.resize();
  frame(4200+i*16);
  const [going,strike]=['going','strike'].map(train=>controls.get('#'+train+'-key').style);
  const right=parseFloat(going.left)+parseFloat(going.width)/2;
  const left=parseFloat(strike.left)-parseFloat(strike.width)/2;
  assert.ok(right<left,'winding targets are distinct at '+w+' × '+h);
  assert.ok(parseFloat(going.height)>=44 && parseFloat(strike.height)>=44);
}
controls.get('#hood').click();
const town=renderedScene.getObjectByName('Miniature houses on the seatboard');
assert.equal(town.visible,false,'the miniature houses stay hidden outside walking mode');
controls.get('#enter').click();
frame(4400);
assert.equal(town.visible,false,'the movement view shows no houses');
controls.get('#walk').click();
assert.equal(town.visible,true,'walking mode reveals the houses');
frame(4416);
const startX=renderedCamera.position.x;
controls.get('#go-forward').pointerdown({ preventDefault() {} });
for (let i=1;i<=400;i++) frame(4416+i*50);
assert.ok(renderedCamera.position.x>startX,'holding forward walks along the street');
const street=town.worldToLocal(renderedCamera.position.clone());
assert.ok(Math.abs(street.x)<1.98 && Math.abs(street.z-.38)<1e-6,'the walker stops at the edge of the seatboard');
controls.get('#walk').click();
assert.equal(town.visible,false,'leaving walking mode hides the houses again');
assert.equal(controls.get('#view').style.touchAction,'none','a swipe on the scene looks around instead of panning the page');
assert.equal(typeof controls.get('#go-forward').click,'function','the walking buttons also answer keyboard activation');
let townMeshes=0;
town.traverse(item => { if (item.isMesh) townMeshes++; });
assert.ok(townMeshes<45,'the town draws as one mesh per material plus the tower hands, not thousands of parts: '+townMeshes);
