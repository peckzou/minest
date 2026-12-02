'use strict';
// The static build of Little City (tools/little-city/build-static.mjs -> school-city/).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-build-'));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));

function walk(dir) {
  const r = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) r.push(...walk(p));
    else r.push(p);
  }
  return r.sort();
}

test('the builder runs', () => {
  const res = spawnSync(process.execPath, ['--no-warnings', path.join(repo, 'tools/little-city/build-static.mjs'), '--modules', '--out', out], { encoding: 'utf8' });
  assert.strictEqual(res.status, 0, res.stderr);
  // ES modules in the temp folder (the real folder is served, never run by Node)
  fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}\n');
});

test('index.html has an import map and no absolute /src/ paths', () => {
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(html, /<script type="importmap">/);
  assert.ok(!/(?:src|href)="\/src\//.test(html), 'absolute /src/ path');
  assert.match(html, /src="\.\/src\/app\/main\.js"/);
  const site = fs.readFileSync(path.join(repo, 'school-city/index.html'), 'utf8');
  for (const m of site.matchAll(/(?:src|href)="\.\/(assets\/[^"?]+)/g)) assert.ok(fs.existsSync(path.join(repo, 'school-city', m[1])), m[1]);
  assert.match(site, /src="\.\/assets\/main\.js\?v=[0-9a-f]{10}"/);
  assert.ok(!/importmap|\/src\//.test(site), 'the site serves the bundle');
  assert.match(html, /littlecity\.io/, 'link back to Little City');
});

test('LICENSE.txt ships with the copy: Little City and three.js, notice and permission text', () => {
  const t = fs.readFileSync(path.join(out, 'LICENSE.txt'), 'utf8');
  assert.ok(t.includes(fs.readFileSync(path.join(repo, 'little-city/LICENSE'), 'utf8').trim()), 'Little City licence, unchanged');
  assert.ok(t.includes(fs.readFileSync(path.join(repo, 'voxel-factory/vendor/three.LICENSE.txt'), 'utf8').trim()), 'three.js licence');
  assert.ok(fs.readFileSync(path.join(repo, 'school-city/LICENSE.txt'), 'utf8') === t, 'school-city/LICENSE.txt is stale');
  assert.match(fs.readFileSync(path.join(out, 'src/ui/school/school-panel.js'), 'utf8'), /\.\/LICENSE\.txt/, 'the panel links to it');
});

test('no output module keeps TypeScript-only or Vite-only forms', () => {
  const js = walk(out).filter((f) => f.endsWith('.js') && !f.includes(`${path.sep}vendor${path.sep}`));
  assert.ok(js.length > 1000, `only ${js.length} modules`);
  const importRe = /(?:(?<![.'"\w$])from\s*|\bimport\s*\(\s*|^[ \t]*import\s*)(['"])([^'"\n]+)\1/gm;
  const bad = [];
  for (const f of js) {
    const code = fs.readFileSync(f, 'utf8');
    if (/import\.meta\.(glob|env)/.test(code)) bad.push(`${f}: import.meta.glob/env`);
    for (const m of code.matchAll(importRe)) {
      const spec = m[2];
      if (spec.startsWith('@/')) bad.push(`${f}: ${spec}`);
      else if (spec.startsWith('.')) {
        if (!fs.existsSync(path.resolve(path.dirname(f), spec))) bad.push(`${f}: unresolved ${spec}`);
      } else if (spec !== 'three' && spec !== 'posthog-js') bad.push(`${f}: bare ${spec}`);
    }
  }
  assert.deepStrictEqual(bad.slice(0, 10), []);
});

test('every output module parses as an ES module', () => {
  const script = `
    const vm = require('node:vm'); const fs = require('node:fs');
    const files = JSON.parse(process.argv[1]); const bad = [];
    for (const f of files) { try { new vm.SourceTextModule(fs.readFileSync(f, 'utf8'), { identifier: f }); } catch (e) { bad.push(f + ': ' + e.message); } }
    console.log(JSON.stringify(bad));`;
  const files = walk(out).filter((f) => f.endsWith('.js') && !f.includes(`${path.sep}vendor${path.sep}`));
  const res = spawnSync(process.execPath, ['--no-warnings', '--experimental-vm-modules', '-e', script, JSON.stringify(files)], { encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.strictEqual(res.status, 0, res.stderr);
  assert.deepStrictEqual(JSON.parse(res.stdout.trim().split('\n').pop()).slice(0, 5), []);
});

test('a built module with no DOM or three dependency runs in Node', async () => {
  const kinds = await import(pathToFileURL(path.join(out, 'src/resolve/kinds.js')).href);
  assert.ok(Object.keys(kinds).length > 0);
});

test('every *.rule.ts is wired into the built discover module', () => {
  const rules = walk(path.join(repo, 'little-city/src/rules')).filter((f) => f.endsWith('.rule.ts'));
  assert.ok(rules.length > 50, `only ${rules.length} rules`);
  const built = fs.readFileSync(path.join(out, 'src/resolve/engine/discover.js'), 'utf8');
  const wired = [...built.matchAll(/^\s*"\/src\/rules\/[^"]+\.rule\.ts": __glob\d+/gm)].length;
  assert.strictEqual(wired, rules.length);
  assert.ok(fs.existsSync(path.join(out, 'src/rules/roles/pavilion.rule.js')) || wired > 0);
});

test('the committed school-city/ is the bundle of these sources', () => {
  const site = path.join(repo, 'school-city');
  const stamp = (d) => JSON.parse(fs.readFileSync(path.join(d, 'build-stamp.json'), 'utf8')).modules;
  assert.strictEqual(stamp(site), stamp(out), 'stale, run: node tools/little-city/build-static.mjs');
  // assets/ is what the page loads; src/, scenarios/ and vendor/ beside it are the modules the tests import
  const js = walk(path.join(site, 'assets')).filter((f) => f.endsWith('.js'));
  assert.ok(js.length < 40, `${js.length} scripts: not bundled?`);
  for (const f of js) {
    const code = fs.readFileSync(f, 'utf8');
    assert.ok(!/from"three"|import\.meta\.(?:glob|env)/.test(code), `${f}: unbundled import`);
    for (const m of code.matchAll(/(?:from|import\()"(\.\/[^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(path.dirname(f), m[1])), `${path.basename(f)}: ${m[1]}`);
      assert.notStrictEqual(m[1], './main.js', 'a chunk importing main.js would run the game twice');
    }
  }
});

test('a first visit loads the school scenario alone, not every scenario', () => {
  const main = fs.readFileSync(path.join(repo, 'little-city/src/app/main.ts'), 'utf8');
  assert.match(main, /import\('\.\.\/\.\.\/scenarios\/school-city\/school-city\.scenario'\)/);
});
