const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { gzipSync } = require('node:zlib');

const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const loader = read('tools/web-launch/payload.js');

function browser(fetch) {
  const toasts = [];
  const ctx = vm.createContext({
    fetch, toast: text => toasts.push(text),
    document: {
      getElementById: id => ({ getAttribute: key => key === 'data-src' ? '/' + id : null }),
      createElement: () => ({ remove() {} }),
      body: { appendChild: node => vm.runInContext(node.textContent, ctx) },
    },
  });
  ctx.window = ctx;
  vm.runInContext(loader, ctx);
  return { ctx, payload: ctx.MinestWebPayload, toasts };
}

test('public web launch payloads remain external and compressed HTML stays below 4.10 MB', () => {
  execFileSync('python3', ['tools/web-launch/patch_payload.py', '--check'], { cwd: root });
  for (const page of ['iphone.html', 'ipad.html', 'index.html']) {
    const html = read(page);
    assert.ok(gzipSync(html, { level: 6 }).length <= 4_100_000, page);
    const ids = [...html.matchAll(/<script type="text\/plain" id="([^"]+)" data-src="\/([^"]+)"><\/script>/g)];
    assert.deepEqual(ids.map(match => match[1]).sort(), ['mn-assets3d-src', 'mn-backpack-models', 'mn-hermes-src',
      'mn-keyflow-src', 'mn-routine-src', 'mn-spatial-home']);
    for (const [, , asset] of ids) {
      assert.ok(fs.statSync(path.join(root, asset)).size > 0, asset);
      if (asset.startsWith('tools/')) assert.ok(read('.vercelignore').split('\n').includes('!' + asset), asset);
    }
  }
});

test('My World keeps the synchronous Studio state its home and asset pickers read', async () => {
  const html = read('iphone.html');
  const start = html.indexOf('Minest · My World 3.0 — Spatial Personal World');
  const end = html.indexOf('// an <img>', start);
  const helpers = html.slice(start, end).match(/  var AS = null;[\s\S]+/);
  assert.ok(helpers, 'Studio state must be initialized inside My World');
  const studio = { info: () => ({ name: 'Centre island' }) };
  const ctx = vm.createContext({ MinestWebPayload: { studio: () => Promise.resolve(studio) } });
  vm.runInContext(helpers[0], ctx);
  assert.equal(vm.runInContext('AS && AS.info()', ctx), null);
  await vm.runInContext('assets()', ctx);
  assert.equal(vm.runInContext('AS.info().name', ctx), 'Centre island');
});

test('a failed Studio request does not redraw and trigger another download', async () => {
  const html = read('iphone.html');
  const callbacks = [
    [/^    if \(!AS\) (a3\(\)\.then\([^\n]+drawer\(\); \}\));/m, 'drawer'],
    [/(a3\(\)\.then\([^\n]+soon\(\);[^\n]+?\}\));/, 'soon'],
    [/(a3\(\)\.then\([^\n]+pkDraw\(\); \}\));/, 'pkDraw'],
  ];
  for (const [pattern, fn] of callbacks) {
    const code = html.match(pattern)?.[1];
    assert.ok(code, fn);
    let result = null, redraws = 0;
    const ctx = vm.createContext({
      a3: () => Promise.resolve(result),
      el: { querySelector: () => ({}) }, V: { tab: 'bld' }, W: {},
      [fn]: () => { redraws++; },
    });
    await vm.runInContext(code, ctx);
    assert.equal(redraws, 0, fn);
    result = {};
    await vm.runInContext(code, ctx);
    assert.equal(redraws, 1, fn);
  }
});

test('fetches nothing on init and shares one same-origin request and evaluation between feature opens', async () => {
  let requests = 0;
  const { ctx, payload } = browser(async (url, options) => {
    requests++;
    assert.equal(url, '/mn-assets3d-src');
    assert.equal(options.mode, 'same-origin');
    return { ok: true, text: async () => 'window.MinestAssets3D = { studio: 6 }; window.evals = (window.evals || 0) + 1;' };
  });
  assert.equal(requests, 0);
  const [studioA, studioB] = await Promise.all([payload.studio(), payload.studio()]);
  assert.equal(studioA.studio, 6);
  assert.equal(studioA, studioB);
  assert.equal(await payload.studio(), studioA);
  assert.equal(requests, 1);
  assert.equal(ctx.evals, 1);
});

test('failed HTTP loads and uninitialized scripts can retry; a cancelled open never mounts', async () => {
  let requests = 0, shown = 0, finish;
  const { payload, toasts } = browser(async () => {
    requests++;
    if (requests === 1) return { ok: false };
    if (requests === 2) return { ok: true, text: async () => '/* no registration */' };
    return { ok: true, text: () => new Promise(resolve => { finish = resolve; }) };
  });
  const entry = payload.entry(() => payload.script('keyflow', 'MinestKeyflowApp'), () => { shown++; });
  await entry.open();
  await entry.open();
  assert.equal(toasts.length, 2);
  const pending = entry.open();
  assert.equal(entry.open(), pending);
  assert.equal(entry.pending(), true);
  entry.cancel();
  assert.equal(entry.pending(), false);
  await new Promise(resolve => setImmediate(resolve));
  finish('window.MinestKeyflowApp = {};');
  await pending;
  assert.equal(shown, 0);
  await entry.open();
  assert.equal(shown, 1);
  assert.equal(requests, 3);
});
