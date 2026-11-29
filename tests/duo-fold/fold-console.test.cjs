/* Duo fold console 2.0: how the left keys stand, and that the Duo pages carry the module.  node --test tests/duo-fold/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '../..'), P = require(path.join(root, 'tools/duo-fold/fold-console.js'));
const js = fs.readFileSync(path.join(root, 'tools/duo-fold/fold-console.js'), 'utf8'), css = fs.readFileSync(path.join(root, 'tools/duo-fold/fold-console.css'), 'utf8');

test('the left keys: one column while every key is a finger high, two when it would run under the screen', () => {
  for (let n = 1; n <= 24; n++) for (const h of [300, 351, 420, 520]) {
    const p = P.plan(n, h), rows = Math.ceil(n / p.cols), used = rows * p.key + (rows - 1) * 6;
    assert.ok(p.key >= 44 && p.key <= 56, n + ' keys in ' + h + ': a key is 44–56 px');
    if (p.cols === 1) assert.ok(used <= h, 'one column fits');
    else assert.ok(n * 44 + (n - 1) * 6 > h, 'two columns only when one would not fit');
  }
  assert.deepEqual(P.plan(6, 351), { cols: 1, key: 53 });
  assert.equal(P.plan(13, 351).cols, 2);
  const p = P.plan(13, 351); assert.ok(7 * p.key + 6 * 6 <= 351, 'the Duo\'s thirteen keys all show at once, no scrolling');
});

test('the module never writes a title, a label or a handler onto the console\'s keys (other features find their keys by those)', () => {
  assert.ok(!/\.title\s*=/.test(js)); assert.ok(!/setAttribute\('aria-label'/.test(js)); assert.ok(!/\.onclick\s*=/.test(js));
  assert.ok(/data-cap/.test(js) && /data-wfp-dup/.test(js));
});

test('every rule is under the console (html.wf-on aside.wf), so no other screen changes', () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
  for (const r of rules) for (const sel of r.split(',')) assert.ok(sel.trim().startsWith('html.wf-on aside.wf'), sel.trim());
});

test('the Duo pages carry the module once, after the console they work on', () => {
  for (const f of ['iPhoneDuo.html', 'ios/Minest/Minest/iPhoneDuo.html']) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.equal(s.split('<script id="mn-fold-console">').length, 2, f); assert.equal(s.split('<style id="mn-fold-console-css">').length, 2, f);
    assert.ok(s.indexOf('<script id="mn-fold-console">') > s.indexOf('mn-world-fold-css'), f);
    assert.ok(s.includes(js.trim()), f + ' holds the current module');
  }
});
