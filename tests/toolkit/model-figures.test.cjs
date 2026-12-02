/* node tests/toolkit/model-figures.test.cjs — every thinking model has a picture, and every beacon in a picture is a
   step that model really has (a renamed step would silently lose its beacon). No page is needed. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const made = [];
global.window = { MinestFxStage: { model: (id) => made.push(id) }, MinestFxModels: { figure: Object.assign(() => ({}), { sky() {}, person() {}, star() {}, gear() {}, lerp() {} }) } };
require(path.join(ROOT, 'tools/toolkit/model-figures.js'));
const models = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/toolkit/data/models.json'), 'utf8')).models;
const src = fs.readFileSync(path.join(ROOT, 'tools/toolkit/model-figures.js'), 'utf8');
const have = window.MinestModelFigures.ids;
assert.equal(new Set(have).size, have.length, 'no model is drawn twice');
assert.deepEqual(made, have.map((id) => 'tk:' + id), 'each picture is registered with the stage under tk:<id>');
for (const m of models) assert.ok(have.includes(m.id), 'no picture for the thinking model ' + m.id);
for (const id of have) {
  const m = models.find((x) => x.id === id); assert.ok(m, 'a picture for a model that does not exist: ' + id);
  const head = src.split("tk('" + id + "'")[1].split('draw:')[0];
  const spots = [...head.matchAll(/id: '([^']+)'/g)].map((x) => x[1]), steps = m.steps.map((s) => s.id);
  assert.deepEqual([...spots].sort(), [...steps].sort(), id + ': the beacons are exactly its steps');
}
const page = fs.readFileSync(path.join(ROOT, 'toolkit.html'), 'utf8');
assert.ok(page.includes('root.MinestModelFigures = {') && page.includes('MinestFxStage = api') , 'toolkit.html carries the pictures and the stage (run tools/toolkit/build.py)');
assert.ok(page.includes(src.slice(src.indexOf("tk('feedback-delay'"), src.indexOf("tk('feedback-delay'") + 400)), 'toolkit.html is built from the current pictures');
// the concept tools: a picture for each of the hundred
const made2 = []; window.MinestFxStage.model = (id) => made2.push(id);
require(path.join(ROOT, 'tools/toolkit/concept-figures.js'));
const concepts = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/toolkit/data/models.json'), 'utf8')).concepts, ch = window.MinestConceptFigures.ids;
assert.equal(new Set(ch).size, ch.length, 'no concept is drawn twice');
assert.deepEqual([...ch].sort(), concepts.map((c) => c.id).sort(), 'every concept tool has a picture, and no picture is for a concept that does not exist');
assert.deepEqual(made2, ch.map((id) => 'cc:' + id));
assert.ok(page.includes('root.MinestConceptFigures = {'), 'toolkit.html carries the concept pictures');
console.log('model figures: ok (' + have.length + ' models, ' + ch.length + ' concepts)');
