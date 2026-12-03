'use strict';
/* FEAT-003: the five engine worlds (bibury, downton, neuschwanstein, venice, hallstatt) are native in My World's pages
   (tools/voxel-common/patch_lib.py + native.js), not iframes. Static checks on the pages and on a small fixture. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const WORLDS = [
  { id: 'bibury', p: 'bb', glob: 'MinestBibury' }, { id: 'downton', p: 'da', glob: 'MinestDownton' },
  { id: 'neuschwanstein', p: 'ns', glob: 'MinestNeuschwanstein' }, { id: 'venice', p: 'vn', glob: 'MinestVenice' },
  { id: 'hallstatt', p: 'hs', glob: 'MinestHallstatt' },
];
const PAGES = ['index.html', 'iphone.html', 'ipad.html', 'iPhoneDuo.html', 'iPhoneDuo72.html'];
const count = (s, needle) => s.split(needle).length - 1;
function block(text, id) {
  const m = new RegExp('<(script|style)[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</\\1>').exec(text);
  return m ? m[2] : null;
}
const pages = PAGES.filter((f) => fs.existsSync(path.join(ROOT, f))).map((f) => ({ f, text: fs.readFileSync(path.join(ROOT, f), 'utf8') }));

test('the pages exist', () => assert.ok(pages.length >= 4));

pages.forEach(({ f, text }) => {
  WORLDS.forEach((w) => {
    test(f + ': ' + w.id + ' has one source block, one world block, one runtime and one global', () => {
      ['src', 'world', 'run', 'style'].forEach((k) => assert.strictEqual(count(text, 'id="mn-' + w.p + '-' + k + '"'), 1, 'mn-' + w.p + '-' + k));
      assert.strictEqual(count(text, '"glob": "' + w.glob + '"'), 1, w.glob);
    });
    test(f + ': ' + w.id + ' ids and CSS carry the prefix', () => {
      const run = block(text, 'mn-' + w.p + '-run'), css = block(text, 'mn-' + w.p + '-style'), src = block(text, 'mn-' + w.p + '-src');
      const markup = JSON.parse(/markup: (".*") \}\)\);/s.exec(run)[1].replace(/<\\\//g, '</'));
      const ids = markup.match(/\bid="[^"]+"/g);
      assert.ok(ids.length > 10);
      ids.forEach((i) => assert.ok(i.startsWith('id="' + w.p + '-'), 'unprefixed ' + i));
      const sel = css.replace(/\{[^{}]*\}/g, '{}').match(/#[A-Za-z][\w-]*/g) || [];
      sel.forEach((s) => assert.ok(s.startsWith('#' + w.p + '-'), 'unprefixed selector ' + s));
      assert.ok(src.includes("el.id = '" + w.p + "-slot'"), 'hotbar ids');
      assert.ok(!/\biframe\b/i.test(markup), 'no iframe in the markup');
    });
    test(f + ': ' + w.id + ' sources compile', () => {
      [block(text, 'mn-' + w.p + '-world'), block(text, 'mn-' + w.p + '-src')].forEach((b) => {
        const parts = b.split(/^\/\*@@ (\S+) \*\/$/m);
        for (let i = 1; i < parts.length; i += 2) assert.doesNotThrow(() => new vm.Script('(function(document,window,location,self){' + parts[i + 1] + '\n})', { filename: parts[i] }), parts[i]);
      });
    });
  });
  test(f + ': one shared shell, one shared runtime, one link layer', () => {
    assert.strictEqual(count(text, 'id="mn-vw-shell"'), 1);
    assert.strictEqual(count(text, 'id="mn-vw-run"'), 1);
    assert.strictEqual(count(text, '/* vw-link begin */'), 1);
    assert.strictEqual(count(text, 'MinestVoxelNative.intercept(url, title)'), 1);
    assert.doesNotThrow(() => new vm.Script(block(text, 'mn-vw-run')));
    assert.doesNotThrow(() => new vm.Script(block(text, 'mn-vw-shell')));
  });
  test(f + ': the picker lists them and Walk in / goOut know them', () => {
    WORLDS.forEach((w) => assert.ok(text.includes('"global": "' + w.glob + '"'), w.glob));   // the One-Tap list (mn-world-series) names each world's global
    assert.ok(text.includes('MinestVoxelNative.forKind('));
    assert.ok(text.includes('WKIN.vw && window[WKIN.vw.g]'));
  });
});

test('sandbox rules in native.js', () => {
  const s = fs.readFileSync(path.join(ROOT, 'tools/voxel-common/native.js'), 'utf8');
  assert.ok(/new Proxy\(window/.test(s) && /new Proxy\(document/.test(s));
  assert.ok(s.includes('ns.__voxelPaused = true'), 'paused while closed');
  assert.ok(!/removeChild|dispose\(/.test(s), 'nothing is disposed on close');
  assert.ok(s.includes('window[cfg.glob] = api'));
});

test('the patch is idempotent (fixture page, all five, run twice)', () => {
  const fx = path.join(__dirname, '_fixture.html');
  const body = [
    '<html><head><title>x</title></head><body>',
    "    // 📚 一键阿德蒙特图书馆 (admont/tools/patch_admont.py)",
    "  function wkOpen() {",
    "    if (((typeof W !== 'undefined' && W && W.mega && W.mega.kind === 'hobbiton') || 0)) { return 1; }",
    "      function goOut() { if (WKIN && WKIN.alp && window.MinestAlps) {",
    "    function openWorldOverlay3D(url, title) {",
    "      var x = 1; }",
    "var native=[['hallstatt','哈尔施塔特','MinestHallstatt']];",
    '</body></html>',
  ].join('\n');
  fs.writeFileSync(fx, body);
  const py = "import sys; sys.path.insert(0,'tools/voxel-common'); import patch_lib\n[patch_lib.run(w, ['tests/world-standard/_fixture.html']) for w in ['bibury','downton','neuschwanstein','venice','hallstatt']]";
  try {
    execFileSync('python3', ['-c', py], { cwd: ROOT, stdio: 'pipe' });
    const once = fs.readFileSync(fx, 'utf8');
    execFileSync('python3', ['-c', py], { cwd: ROOT, stdio: 'pipe' });
    assert.strictEqual(fs.readFileSync(fx, 'utf8'), once, 'second run changed the page');
    WORLDS.forEach((w) => ['src', 'world', 'run', 'style'].forEach((k) => assert.strictEqual(count(once, 'id="mn-' + w.p + '-' + k + '"'), 1)));
    assert.strictEqual(count(once, 'id="mn-vw-run"'), 1);
    assert.strictEqual(count(once, 'WKIN.vw && window[WKIN.vw.g]'), 1);
    assert.ok(once.includes("['bibury','拜伯里','MinestBibury']"));
  } finally { fs.rmSync(fx, { force: true }); }
});
