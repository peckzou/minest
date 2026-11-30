const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const runner = path.resolve(__dirname, '../../tools/release/smoke.mjs');
const pages = ['/iphone.html', '/ipad.html', '/index.html'];
const html = `<!doctype html><base href="/core/">
  <!-- <img src="/ignored-comment"> -->
  <script>const text = '<img src="/ignored-script">';</script>
  <script src=site.js></script>
  <link rel="stylesheet" href='site.css?v=1&amp;x=2'>
  <img src="logo.png" srcset="logo.png 1x, logo-hd.png 2x">
  <video poster="poster.jpg"></video>
  <a href="../linked#id">Next</a>
  <a href="#local">Local fragment</a><a href="https://example.invalid">External</a>
  <img src="data:image/svg+xml;base64,AAAA">`;
let broken = false;
const requests = [];
const server = http.createServer((req, res) => {
  requests.push(req.url);
  if (req.url === '/') {
    res.writeHead(307, { Location: '/iphone.html' }).end();
  } else if (pages.includes(req.url)) {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end(html);
  } else if (req.url === '/core/site.js') {
    res.writeHead(200, { 'Content-Type': broken ? 'text/html' : 'text/javascript' }).end('script');
  } else if (req.url === '/core/site.css?v=1&x=2') {
    res.writeHead(200, { 'Content-Type': 'text/css' }).end(broken ? '' : 'a {}');
  } else if (req.url === '/linked') {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end('linked');
  } else if (req.url === '/core/logo.png' || (!broken && ['/core/logo-hd.png', '/core/poster.jpg'].includes(req.url))) {
    res.writeHead(200, { 'Content-Type': 'image/png' }).end('image');
  } else if (broken && req.url === '/core/poster.jpg') {
    res.writeHead(302, { Location: 'https://example.invalid' }).end();
  } else {
    res.writeHead(404).end();
  }
});

async function test() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const smoke = () => run(process.execPath, [runner, '--base', base], { timeout: 10_000 });
    const good = await smoke();
    assert.match(good.stdout, /WEB SMOKE: PASS \(10\/10\)/);
    assert.equal(requests.filter(url => url === '/core/site.js').length, 1, 'shared assets are fetched once');
    assert(!requests.some(url => url.includes('ignored')));
    broken = true;
    await assert.rejects(smoke, error => {
      assert.equal(error.code, 1);
      assert.match(error.stdout, /WEB SMOKE: FAIL \(6\/10\)/);
      assert.match(error.stdout, /site\.js.*expected JavaScript/);
      assert.match(error.stdout, /site\.css.*empty body/);
      assert.match(error.stdout, /logo-hd\.png.*HTTP 404/);
      assert.match(error.stdout, /poster\.jpg.*Redirect leaves the site/);
      return true;
    });
    await assert.rejects(run(process.execPath, [runner, '--base', 'file:///']), error => error.code === 1 && /WEB SMOKE: FAIL/.test(error.stdout));
    console.log('production smoke: ok');
  } finally {
    server.close();
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
