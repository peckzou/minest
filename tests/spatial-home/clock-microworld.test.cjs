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
for (const id of ['melody','going-key','strike-key','chime-key','chime-level']) assert.match(html, new RegExp('id="'+id+'"'));

const ctx = {
  fillRect() {}, strokeRect() {}, beginPath() {}, arc() {}, ellipse() {}, moveTo() {}, lineTo() {},
  stroke() {}, fill() {}, fillText() {}, strokeText() {}, putImageData() {}, save() {}, restore() {},
  clip() {}, closePath() {}, rect() {},
  translate() {}, rotate() {}, scale() {}, quadraticCurveTo() {}, bezierCurveTo() {},
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w*h*4) }),
  createRadialGradient: () => ({ addColorStop() {} }),
  createLinearGradient: () => ({ addColorStop() {} })
};
const window = { THREE: T };
vm.runInNewContext(source('longcase.js'), { window, document: { createElement: () => ({ getContext: () => ctx }) } });
const build = () => {
  const scene = new T.Scene();
  const clock = window.ClockLongcase.createLongcase(scene);
  scene.updateMatrixWorld(true);
  return { scene, clock };
};
const { scene, clock } = build();
const node = name => {
  const item = scene.getObjectByName(name);
  assert.ok(item, name);
  return item;
};
const all = name => { const found=[]; scene.traverse(item => { if (item.name===name) found.push(item); }); return found; };
const near = (actual, expected, tolerance=1e-8, what='') =>
  assert.ok(Math.abs(actual-expected) <= tolerance, `${what} ${actual} ≈ ${expected}`);
for (const name of ['Burr walnut Berlin case','Bonnet top','Floral marquetry tympanum','Floral marquetry plinth panel',
  'Hinged trunk door','Hinged glazed hood door','Door key with tassel','Moon-phase disc (59 teeth)','Hemisphere hump',
  'Solid rear movement plate','Skeletonised front plate','Cutaway front plate bearings','Winding square',
  'Engraved maker’s plate','Graham deadbeat anchor and crutch','12-step hour snail','Pivoted rack hook',
  'Warning and locking lever','Gathering pallet','Chime cylinder','Chime pins (three tunes)','Hammer bank arbor',
  'Tube rack','Hour hammer lifting rod','Bevel drive to the chime cylinder','Lyre pendulum','Pierced bob centre',
  'Back cock carrying the suspension','Miniature houses on the seatboard']) node(name);

// Hermle Berlin 01210-031171 envelope and the W-1171 movement's published sizes.
const size = object => new T.Box3().setFromObject(object).getSize(new T.Vector3());
const caseSize = size(node('Burr walnut Berlin case'));
near(caseSize.y, 2.20, .012, 'case height');
near(caseSize.x, .71, .015, 'case width at the bonnet ears');
near(caseSize.z, .36, .02, 'case depth');
const dialPlate = size(node('Brass dial plate'));
near(dialPlate.x, .280, .004, 'dial width');
near(dialPlate.y, .396, .004, 'dial height');
const plate = size(node('Solid rear movement plate'));
near(plate.x, .220, .003, 'movement plate width');
near(plate.y, .152, .003, 'movement plate height');
const plateZ = name => new T.Box3().setFromObject(node(name));
near(plateZ('Skeletonised front plate').min.z-plateZ('Solid rear movement plate').max.z, .040, .002, 'plates 40 mm apart');
const pendulumBox = new T.Box3().setFromObject(node('Seconds pendulum and suspension spring'));
const suspension = node('Seconds pendulum and suspension spring').getWorldPosition(new T.Vector3());
near(suspension.y-pendulumBox.min.y, 1.14+.012, .03, 'nominal 114 cm pendulum (to the regulator)');
near(size(node('Pendulum bob')).x, .22, .005, 'Ø220 mm bob');
const weights = all('Cable pulley and driving weight');
assert.equal(weights.length, 3, 'three cable weights');
for (const shell of all('Brass weight shell')) {
  const s = size(shell);
  near(s.x, .060, .001, 'Ø60 mm weight shell');
  near(s.y, .278, .001, '278 mm weight shell');
}
const tubes = Array.from({length:9}, (_,i) => node('Tubular chime • tube '+i));
for (let i=2;i<9;i++) assert.ok(tubes[i].userData.length < tubes[i-1].userData.length,
  'the eight chime tubes shorten as they rise in pitch');
assert.ok(tubes[0].userData.length > tubes[1].userData.length, 'the hour tube is the longest');
assert.equal(clock.hammers.length, 9);
assert.equal(clock.face.keys.length, 3, 'three winding arbors');

const escape = node('Going • escape wheel');
const third = node('Going • third wheel');
const center = node('Going • centre wheel');
const great = node('Going • great wheel and cable drum');
const strikeGreat = node('Strike • great wheel and cable drum');
const pin = node('Strike • pin wheel');
const pallet = node('Strike • pallet wheel');
const warning = node('Strike • warning wheel');
const fly = node('Strike • fan fly');
const chimeGreat = node('Chime • great wheel and cable drum');
const second = node('Chime • second wheel and cylinder drive');
const chimeWarning = node('Chime • warning wheel');
const chimeFly = node('Chime • fan fly');
const rack = node('Falling rack and tail');
const pendulum = node('Seconds pendulum and suspension spring');
const cylinder = node('Chime cylinder');
const phase = part => part.rotation.z;
let teeth = 0, leaves = 0, pillars = 0;
clock.movement.traverse(item => {
  if (item.name.startsWith('Crossed wheel')) teeth++;
  if (item.name.startsWith('Hardened pinion')) leaves++;
  if (item.name==='Turned movement pillar') pillars++;
});
assert.equal(teeth, 13, 'crossed wheels across going, strike, chime and motion work');
assert.equal(leaves, 12, 'a visible pinion for each gear mesh');
assert.equal(pillars, 4);
for (const [wheel,pinion,teeth,leaves,module] of [
  [great,center,96,12,.01684], [center,third,64,8,.01684], [third,escape,60,8,.01684],
  [strikeGreat,pin,84,12,.01575], [pin,pallet,48,6,.01684], [pallet,warning,44,8,.01684], [warning,fly,36,8,.01684],
  [chimeGreat,second,80,10,.015], [second,chimeWarning,60,6,.015], [chimeWarning,chimeFly,40,8,.015]
]) {
  assert.ok(wheel.getObjectByName('Crossed wheel • '+teeth+' teeth'), teeth+' teeth');
  assert.ok(pinion.getObjectByName('Hardened pinion • '+leaves+' leaves'), leaves+' leaves');
  near(wheel.position.distanceTo(pinion.position),(teeth+leaves)*module/2);
}
// Winding squares line up with the three dial holes: strike left, going centre, chime right.
const squares = all('Winding square').map(square => square.getWorldPosition(new T.Vector3()));
const holes = clock.face.keys.map(key => key.getWorldPosition(new T.Vector3()));
for (const hole of holes) assert.ok(squares.some(square => Math.hypot(square.x-hole.x,square.y-hole.y) < 1e-4),
  'a winding square behind the hole at '+hole.x.toFixed(3));
assert.ok(holes[1].x < holes[0].x && holes[0].x < holes[2].x);

const heard = [];
const update = time => clock.update(time, event => heard.push({ time, ...event }));
assert.equal(update(0).phase, 'locked');
const startSecondsAngle = phase(clock.face.seconds);
near(startSecondsAngle,-2*Math.PI*54/60);
update(.5);
assert.ok(phase(pendulum)>0);
update(1.5);
assert.ok(phase(pendulum)<0);
near(phase(third),-phase(escape)*8/60);
near(phase(center),-phase(third)*8/64);
near(phase(great),-phase(center)*12/96);
near(phase(clock.face.seconds)-startSecondsAngle,phase(escape));
near(phase(clock.face.hour),phase(clock.face.minute)/12);

// 15:00 — the full Westminster hour (four phrases on tubes 1, 4, 5, 6) and then three on the hour tube.
const first = update(5.5);
assert.equal(first.phase,'chiming');
assert.equal(first.quarter,4);
assert.equal(first.count,3);
assert.equal(heard.length,0);
const westminsterHour = [4,6,5,1, 4,5,6,4, 6,4,5,1, 1,5,6,4];
const tune = window.ClockLongcase.TUNES[0];
const laneX = tube => -1.6+tube*.4;
const pins = node('Chime pins (three tunes)');
const pinMatrix = new T.Matrix4(), pinPosition = new T.Vector3();
let pinIndex = tune.quarters[0].flat().length+tune.quarters[1].flat().length+tune.quarters[2].flat().length;
let at = 5.15+.85;
tune.quarters[3].forEach((phrase,j) => {
  phrase.forEach((tube,n) => {
    const hammer = clock.hammers[tube];
    update(at-.12);
    assert.ok(hammer.rotation.x < -.08, 'hammer '+tube+' is lifted before its note');
    update(at);
    assert.equal(heard.at(-1).tube, tube);
    near(hammer.rotation.x, 0, 1e-6, 'the hammer falls onto tube '+tube);
    pins.getMatrixAt(pinIndex++, pinMatrix);
    pinPosition.setFromMatrixPosition(pinMatrix).applyEuler(cylinder.rotation);
    near(pinPosition.y, .25, 1e-6, 'its pin is at the top of the barrel');
    near(pinPosition.x+cylinder.position.x, laneX(tube), 1e-6, 'under the tail of hammer '+tube);
    at += tune.gap;
  });
  at += 1.0;
});
for (let t = at; t < 40; t += .05) update(t);
assert.deepEqual(heard.filter(e => e.kind==='chime').map(e => e.tube), westminsterHour);
const blows = heard.filter(e => e.kind==='strike');
assert.deepEqual(blows.map(e => [e.tube,e.n,e.count]), [[0,1,3],[0,2,3],[0,3,3]]);
assert.ok(blows[0].time > heard[15].time+1, 'the hour follows the last phrase');
near(cylinder.rotation.x % (2*Math.PI), 0, 1e-9, 'the barrel turns once an hour and locks');
near(phase(strikeGreat),-phase(pin)*12/84);
near(phase(pallet),-phase(pin)*8);
near(phase(warning),-phase(pallet)*44/8);
near(phase(fly),-phase(warning)*36/8);
near(phase(second),-phase(chimeGreat)*8);
near(phase(chimeWarning),-phase(second)*10);
near(phase(chimeFly),-phase(chimeWarning)*5);
assert.equal(update(60).phase,'locked');
near(phase(escape),-2*Math.PI);
near(phase(rack),0);

// Quarters, the chime selection lever and the silent lever.
const quarter = (time,fn) => { const from=heard.length; fn?.(); for (let t=time;t<time+40;t+=.25) update(t); return heard.slice(from); };
const q1 = quarter(905);
assert.deepEqual(q1.map(e=>[e.kind,e.tube]),[[ 'chime',6],['chime',5],['chime',4],['chime',1]],'15:15 — one phrase, no hour');
assert.equal(clock.select(1).name,'Whittington');
near(cylinder.position.x,0,1e-9,'the barrel slides to the Whittington pins');
const q2 = quarter(1805);
assert.deepEqual(q2.map(e=>e.tube),[8,2,7,3,6,4,5,1,8,6,4,2,7,5,3,1],'15:30 — Whittington second quarter');
assert.ok(q2.every(e=>e.tune==='Whittington'));
assert.equal(clock.select(2).name,'St. Michael');
const q3 = quarter(2705);
assert.equal(q3.length,24);
assert.deepEqual(q3.slice(0,8).map(e=>e.tube),[7,8,3,4,2,5,6,1],'15:45 — St Michael third quarter');
clock.silence(true);
assert.deepEqual(quarter(3605),[],'the silent lever stops the 16:00 chime and strike');
clock.silence(false);
clock.select(0);
const q16 = quarter(4505);
assert.equal(q16.length,4,'chiming resumes at 16:15');

// Automatic night shut-off: 22:00 sounds, then nothing until the 07:00 chime.
const night = build().clock;
const nightHeard = [];
const nightUpdate = time => night.update(time, event => nightHeard.push(event));
nightUpdate(0);
const at22 = 7*3600+6;
nightUpdate(at22-1);
nightHeard.length = 0;
for (let t=at22-1;t<at22+45;t+=.5) nightUpdate(t);
assert.equal(nightHeard.filter(e=>e.kind==='strike').length,10,'22:00 strikes ten');
nightHeard.length = 0;
nightUpdate(at22+9*3600-60);
assert.equal(nightHeard.length,0,'quiet through the night');
for (let t=at22+9*3600-60;t<at22+9*3600+40;t+=.5) nightUpdate(t);
assert.equal(nightHeard.filter(e=>e.kind==='strike').length,7,'07:00 strikes seven');
assert.equal(nightHeard.filter(e=>e.kind==='chime').length,16);

// Moon: one of 59 teeth at midnight.
const moon = clock.face.moon;
const beforeMidnight = (() => { update(9*3600); return moon.rotation.z; })();
update(9*3600+7);
near(moon.rotation.z-beforeMidnight,-2*Math.PI/59,1e-9,'the moon disc advances one tooth');

// Demo: the displayed hour, with its full chime; a request during an hourly run waits for it.
const demo = build().clock;
const demoHeard = [];
demo.update(0);
demo.demo(1);
for (let t=1;t<23.5;t+=.25) demo.update(t, e => demoHeard.push(e));
assert.equal(demoHeard.filter(e=>e.kind==='chime').length,16);
assert.deepEqual(demoHeard.filter(e=>e.kind==='strike').map(e=>e.count),[2,2],'14:59 demo strikes two');
const queued = build().clock, queuedHeard = [];
queued.update(5.5);
queued.demo(5.5);
for (let t=5.5;t<90;t+=.25) queued.update(t, e => queuedHeard.push(e));
assert.deepEqual(queuedHeard.filter(e=>e.kind==='strike').map(e=>e.count),[3,3,3,3,3,3],
  'the hourly run, then one demo of the displayed hour');

// Winding and running down.
const windingScene = build();
const windingClock = windingScene.clock;
const pulleys = [];
windingScene.scene.traverse(item => { if (item.name==='Cable pulley and driving weight') pulleys.push(item); });
windingClock.update(0);
assert.ok(windingClock.levels().every(level => level===1),'the clock starts fully wound');
assert.equal(windingClock.wind(0,2*Math.PI),0,'a fully wound train stops the crank');
windingClock.update(8*3600); // one turn of the going drum
const initial = windingClock.levels();
const low = pulleys.map(weight=>weight.position.y);
assert.equal(windingClock.wind(0,-Math.PI),0,'reversing the crank does not wind the ratchet');
assert.equal(windingClock.wind(0,2*Math.PI),24);
near(windingClock.levels()[0],initial[0]+1/24);
near(windingClock.levels()[1],initial[1]);
assert.equal(windingClock.wind(1,Math.PI),12);
assert.equal(windingClock.wind(2,Math.PI),12);
windingClock.update(0);
assert.ok(pulleys.every((weight,i)=>weight.position.y>low[i]),'winding each train raises its own weight');
windingClock.nightShutOff(false); // chiming through the night spends the chime reserve before the going one
const exhausted=25*8*3600; // the going train: 24 turns, one spent and wound back, eight hours a turn
const lastHeard=[];
assert.equal(windingClock.update(exhausted,e=>lastHeard.push(e)).phase,'stalled','the chime runs down first');
near(windingClock.levels()[0],0);
near(windingClock.levels()[2],0);
const hand=phase(windingClock.face.minute);
const wornPendulum=windingScene.scene.getObjectByName('Seconds pendulum and suspension spring');
windingClock.update(exhausted+.5,e=>lastHeard.push(e));
const residual=Math.abs(phase(wornPendulum));
assert.ok(residual>0);
const delivered=lastHeard.length;
windingClock.update(exhausted+8.5,e=>lastHeard.push(e));
assert.ok(Math.abs(phase(wornPendulum))<residual*.04,'unpowered pendulum coasts to rest');
near(phase(windingClock.face.minute),hand);
assert.equal(lastHeard.length,delivered);
windingClock.wind(2,2*Math.PI);
assert.notEqual(windingClock.update(exhausted+12,e=>lastHeard.push(e)).phase,'stalled','winding the chime restarts it');
assert.ok(lastHeard.length>delivered);
near(phase(windingClock.face.minute),hand);
windingClock.wind(0,2*Math.PI*40);
near(windingClock.levels()[0],1);
windingClock.update(exhausted+13);
assert.notEqual(phase(windingClock.face.minute),hand);

// The rack shoe lands on the snail step for every hour.
const snailClock = build();
snailClock.clock.nightShutOff(false);
const snail = snailClock.scene.getObjectByName('12-step hour snail');
const shoe = snailClock.scene.getObjectByName('Rack tail contact shoe');
const probe = new T.Raycaster();
snail.children[0].material.side = T.DoubleSide;
let clock24 = 0;
for (let hour = 15; hour <= 26; hour++) {
  let state;
  for (clock24 = Math.max(clock24,(hour-15)*3600+5); ; clock24 += .25) {
    state = snailClock.clock.update(clock24);
    if (state.phase==='striking') break;
  }
  assert.equal(state.count, hour%12 || 12);
  snailClock.scene.updateMatrixWorld();
  const tip = snail.worldToLocal(shoe.getWorldPosition(new T.Vector3()));
  const origin = snail.localToWorld(new T.Vector3(0,0,tip.z));
  const radial = tip.clone().setZ(0);
  probe.set(origin,radial.clone().normalize().transformDirection(snail.matrixWorld));
  const edge = probe.intersectObject(snail.children[0])[0];
  assert.ok(edge,'cam edge at hour '+hour);
  const clearance=radial.length()-edge.distance/snailClock.clock.movement.scale.x-shoe.geometry.parameters.radius;
  assert.ok(Math.abs(clearance)<.001,'rack shoe touches the snail at hour '+hour+': '+clearance);
  clock24 += 60;
}
console.log('clock micro-world: Berlin case and dial sizes, W-1171 trains, three tunes on nine tubes, night shut-off, moon and rack checked');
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
const shells=[];
renderedScene.traverse(item => { if (item.name==='Brass weight shell') shells.push(item); });
const windingWeights=shells.map(shell=>shell.parent);
assert.equal(shells.length,3);
function checkTrunkFraming() {
  for (const part of [bob,...shells]) {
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
for (const [i,train] of ['going','strike','chime'].entries()) {
  const crank=controls.get('#'+train+'-key'), meter=controls.get('#'+train+'-level');
  const x=parseFloat(crank.style.left), y=parseFloat(crank.style.top), r=parseFloat(crank.style.width)*.39;
  const before=meter.value;
  const weightBefore=windingWeights[i].position.y;
  assert.ok(x-r>0 && x+r<browser.innerWidth && y-r>0 && y+r<browser.innerHeight, train+' crank on screen');
  const event=(a,id=i+1)=>({pointerId:id,button:0,clientX:x+r*Math.sin(a),clientY:y-r*Math.cos(a)});
  crank.pointerdown(event(0));
  assert.equal(crank.captured,i+1);
  for(let j=1;j<=16;j++) crank.pointermove(event(j*Math.PI/8));
  crank.pointercancel(event(0));
  for(let j=1;j<=16;j++) crank.pointermove(event(j*Math.PI/8));
  frame(1060+i*10);
  assert.equal(before,100,'the '+train+' train starts fully wound');
  assert.equal(meter.value,100,'a full train stays full');
  near(windingWeights[i].position.y,weightBefore,1e-9,'the '+train+' weight stays at the top');
  assert.match(controls.get('#caption').textContent,/已经上满/,'the page says the '+train+' train is full');
}
controls.get('#hood').click();
assert.equal(controls.get('#winding').hidden,true);
const melody=controls.get('#melody');
for (const label of ['报时：惠廷顿','报时：圣米迦勒','报时：静音','报时：西敏寺']) {
  melody.click();
  assert.equal(melody.textContent,label);
}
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
assert.ok(renderedScene.getObjectByName('Chime cylinder').rotation.x !== 0,'the barrel turns without pressing resume');
const heads=[];
renderedScene.traverse(item => { if (item.name==='Hammer head') heads.push(item); });
assert.equal(heads.length,9);
const vertex = new T.Vector3();
for (let step = 1; step <= 30; step++) {
  frame(1300 + step*250);
  for (const head of heads) {
    vertex.copy(head.getWorldPosition(new T.Vector3())).project(renderedCamera);
    assert.ok(Math.abs(vertex.x)<.98 && Math.abs(vertex.y)<.98,'every hammer head stays inside a 390 × 844 frame');
  }
}
controls.get('#enter').click();
controls.get('#hood').click();
for (const [i,[w,h]] of [[844,390],[740,360],[667,375],[390,844],[360,640]].entries()) {
  browser.innerWidth=w;
  browser.innerHeight=h;
  browser.window.resize();
  frame(9200+i*16);
  const targets=['going','strike','chime'].map(train=>controls.get('#'+train+'-key').style)
    .map(s=>({left:parseFloat(s.left)-parseFloat(s.width)/2,right:parseFloat(s.left)+parseFloat(s.width)/2,height:parseFloat(s.height)}))
    .sort((a,b)=>a.left-b.left);
  for (let j=1;j<3;j++) assert.ok(targets[j-1].right<targets[j].left,'winding targets are distinct at '+w+' × '+h);
  assert.ok(targets.every(t=>t.height>=44));
}
controls.get('#hood').click();
const town=renderedScene.getObjectByName('Miniature houses on the seatboard');
assert.equal(town.visible,false,'the miniature houses stay hidden outside walking mode');
controls.get('#enter').click();
frame(9400);
assert.equal(town.visible,false,'the movement view shows no houses');
controls.get('#walk').click();
assert.equal(town.visible,true,'walking mode reveals the houses');
frame(9416);
const startX=renderedCamera.position.x;
controls.get('#go-forward').pointerdown({ preventDefault() {} });
for (let i=1;i<=400;i++) frame(9416+i*50);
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
console.log('clock page: three cranks, chime selector, framing of the trunk and hammer bank, walking mode checked');
