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
assert.match(html, /\.\.\/spatial-home\/js\/furniture\.js/);

const ctx = { fillRect() {}, beginPath() {}, arc() {}, moveTo() {}, lineTo() {}, stroke() {}, fillText() {} };
const window = { THREE: T };
vm.runInNewContext(source('movement.js'), { window, document: { createElement: () => ({ getContext: () => ctx }) } });
const scene = new T.Scene();
const update = window.ClockMovement.createMovement(scene);
const [movement] = scene.children;
const groups = movement.children.filter(node => node.isGroup);
assert.ok(movement.children.filter(node => node.isInstancedMesh).reduce((sum, node) => sum + node.count, 0) > 5000,
  'city includes instanced buildings, streets and facade details');
update(0);
const angles = new Map(groups.map(node => [node, node.rotation.y]));
update(.2);
const moving = groups.filter(node => node.rotation.y !== angles.get(node));
assert.equal(moving.length, 11, 'nine gears, balance and pallet fork move');
assert.ok(moving[0].rotation.y > angles.get(moving[0]) && moving[1].rotation.y < angles.get(moving[1]),
  'adjacent wheels counter-rotate');
update(.4);
assert.ok(moving[8].rotation.y < 0 && moving[9].rotation.y < 0, 'balance and pallet fork reverse');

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
console.log('clock micro-world: local entry assets, detailed city and animated movement checked');
console.log('clock optics: horizontal/vertical DOF and bloom use reduced targets; composite retains the sharp image');
