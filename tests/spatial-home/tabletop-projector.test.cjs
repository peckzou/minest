'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const T = require('../../vendor/three.min.js');
const dir = path.resolve(__dirname, '../../hologram-2');
const read = file => fs.readFileSync(path.join(dir, file), 'utf8');
const { split, screenPoint, revealHeight } = require('../../hologram-2/transmission-layout.js');
const { makeFigure, crown } = require('../../hologram-2/transmission-rig.js');

const panels = split(880, [{top: 460, height: 420}, {top: 0, height: 430}]);
assert.deepEqual(panels, {upper: 430, lower: 460});
for (const segments of [null, [{top: 0, height: 880}, {top: 0, height: 880}]]) {
  assert.deepEqual(split(880, segments, .4), {upper: 352, lower: 352});
}
assert.equal(screenPoint(300, 430, 600, 880, panels, true), null, 'do not pick in the hinge');
assert.deepEqual(screenPoint(300, 460, 600, 880, panels, true), {x: 0, y: 1, view: 'lower'});
assert.deepEqual(screenPoint(300, 215, 600, 880, panels, true), {x: 0, y: 0, view: 'upper'});
assert.deepEqual(screenPoint(300, 440, 600, 880, panels, false), {x: 0, y: 0, view: 'flat'});

const H = {};
vm.runInNewContext(read('off-axis.js'), {THREE: T, window: {HOLO: H}});
const vec = (x,y,z) => new T.Vector3(x,y,z);
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, `${a} should equal ${b}`);
const eye = vec(0,5,9), up = new T.PerspectiveCamera(), lo = new T.PerspectiveCamera();
H.offAxis(up, vec(-2,0,0), vec(2,0,0), vec(-2,3,0), eye);
H.offAxis(lo, vec(-2,0,3), vec(2,0,3), vec(-2,0,0), eye);
for (const x of [-2, -.25, 2]) {
  const seam = vec(x,0,0);
  const a = seam.clone().project(up), b = seam.clone().project(lo);
  close(a.x, b.x); close(a.x, x/2); close(a.y, -1); close(b.y, 1);
}

const figure = makeFigure(T);
figure.root.position.z = .9;
function pose(t, strength) {
  figure.pose(t, strength, .8, -.16);
  figure.root.updateMatrixWorld(true);
  return new T.Box3().setFromObject(figure.root);
}
const poseA = pose(0,0);
const transforms = () => {
  const values = [];
  figure.root.traverse(o => { if (o.isMesh) values.push(...o.matrixWorld.elements); });
  return values;
};
const initial = transforms();
pose(1,0);
assert.notDeepEqual(transforms(), initial, 'the idle pose is animated');
pose(0,1);
assert.notDeepEqual(transforms(), initial, 'calling changes the pose at fixed time');
const poseB = pose(0,0);
assert.ok(revealHeight(0, false, crown) < poseA.min.y);
const half = revealHeight(1.2, false, crown);
assert.ok(half > poseB.min.y && half < poseB.max.y);
assert.ok(revealHeight(3, false, crown) > poseB.max.y);
assert.ok(revealHeight(0, true, crown) > poseB.max.y, 'reduced motion is fully visible immediately');

// Round-trip a visible mesh on each physical display through CSS coordinates and a real raycast.
for (const [view, camera, start, height] of [['upper',up,0,430], ['lower',lo,460,420]]) {
  const ray = new T.Raycaster();
  let hit = false;
  figure.root.traverse(o => {
    if (hit || !o.isMesh) return;
    o.geometry.computeBoundingSphere();
    const p = o.localToWorld(o.geometry.boundingSphere.center.clone()).project(camera);
    if (Math.abs(p.x) >= 1 || Math.abs(p.y) >= 1) return;
    const ndc = screenPoint((p.x+1)*300, start+(1-p.y)*height/2, 600, 880, panels, true);
    assert.equal(ndc.view, view);
    ray.setFromCamera(ndc, camera);
    hit = ray.intersectObject(figure.root,true).length > 0;
  });
  assert.ok(hit, `touch can reach the articulated figure on the ${view} display`);
}

for (const [page, controller] of [['index.html','v2.js'], ['transmission.html','transmission.js']]) {
  const scripts = [...read(page).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  const i = scripts.indexOf('off-axis.js');
  assert.ok(i > scripts.indexOf('../hologram/js/materials.js') && scripts.indexOf(controller) > i);
  for (const asset of scripts) assert.ok(fs.existsSync(path.resolve(dir, asset)), asset);
}
const relayLink = read('index.html').match(/<a\b[^>]*href="transmission\.html"[^>]*>/)[0];
assert.match(relayLink, /target="_blank"/, 'the cached Spatial Home gallery frame must not navigate to an exhibit');
assert.match(relayLink, /rel="noopener"/);
assert.match(read('transmission.html'), /href="index\.html"/);
