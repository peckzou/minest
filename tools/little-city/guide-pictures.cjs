/* The Almanac's pictures of the buildings minest added (little-city/src/minest/buildings.ts and the schools), drawn as
   upstream's `npm run guide` draws its own (little-city/tools/guide), without npm or Vite.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/little-city/guide-pictures.cjs [--clips] [id …]
   Writes little-city/public/guide/<id>.webp, or with --clips the clips of them being built (clips/<id>.webm and .mp4,
   as upstream's `npm run guide -- --clips`; needs ffmpeg with libvpx-vp9 and libx264); then rebuild school-city/. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { spawnSync, execFileSync } = require('child_process');
const CLIPS = process.argv.includes('--clips'), args = process.argv.slice(2).filter(a => a !== '--clips'), FPS = 24, OPEN = 1.2, XF = 0.5;
const root = path.resolve(__dirname, '../..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-guide-'));
async function clips(p, ids) {
  const out = path.join(root, 'little-city/public/guide/clips'), ffmpeg = fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
  for (const id of ids) {
    const { frames, taps, formed } = await p.evaluate(i => window.__guide.beginClip(i, {}), id), f = path.join(dir, 'frames-' + id); fs.mkdirSync(f);
    for (let n = 0; n < frames; n++) { const url = await p.evaluate(() => window.__guide.clipFrame()); fs.writeFileSync(path.join(f, 'f' + String(n).padStart(4, '0') + '.png'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); }
    // the same filter graph and encoders as upstream's tools/guide.mjs
    const last = path.join(f, 'f' + String(frames - 1).padStart(4, '0') + '.png');
    const input = ['-y', '-v', 'error', '-loop', '1', '-framerate', String(FPS), '-t', String(OPEN + XF), '-i', last, '-framerate', String(FPS), '-i', path.join(f, 'f%04d.png')];
    const graph = `[0:v]format=rgb24,fps=${FPS},settb=AVTB[a];[1:v]format=rgb24,fps=${FPS},settb=AVTB[b];[a][b]xfade=transition=fade:duration=${XF}:offset=${OPEN},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`;
    const colour = ['-filter_complex', graph, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'], w = path.join(out, id + '.webm'), m = path.join(out, id + '.mp4');
    execFileSync(ffmpeg, [...input, ...colour, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '46', '-deadline', 'good', '-cpu-used', '1', '-row-mt', '1', '-g', '600', '-an', w]);
    execFileSync(ffmpeg, [...input, ...colour, '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '31', '-profile:v', 'high', '-g', '600', '-movflags', '+faststart', '-an', m]);
    fs.rmSync(f, { recursive: true, force: true }); console.log(id, (OPEN + frames / FPS).toFixed(1) + ' s', taps.length + ' taps, built at ' + (formed + 1), (fs.statSync(w).size / 1024).toFixed(0) + ' + ' + (fs.statSync(m).size / 1024).toFixed(0) + ' KB');
  }
}
(async () => {
  const r = spawnSync(process.execPath, ['--no-warnings', path.join(__dirname, 'build-static.mjs'), '--modules', '--guide', '--out', dir], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr);
  const map = JSON.stringify({ imports: { three: '/vendor/three/three.module.js', 'posthog-js': '/vendor/posthog-stub.js' } });
  fs.writeFileSync(path.join(dir, 'guide.html'), '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden;background:#f2ede3}#town{display:block;width:100vw;height:100vh}</style><canvas id="town"></canvas><script type="importmap">' + map + '</script><script type="module" src="/tools/guide/main.js"></script>');
  const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
  const server = http.createServer((q, s) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); });
  await new Promise(k => server.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 180, height: 135 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => console.error(e.message));
    await p.goto('http://127.0.0.1:' + server.address().port + '/guide.html'); await p.waitForFunction(() => window.__guide, null, { timeout: 60000 });
    const src = fs.readFileSync(path.join(root, 'little-city/src/minest/buildings.ts'), 'utf8'), ids = args.length ? args : [...src.matchAll(/^    id: '([a-z-]+)', kind:/gm)].map(m => m[1]).concat(['university', 'high-school', 'primary-school', 'kindergarten']);
    if (CLIPS) return await clips(p, ids);
    for (const id of ids) { const url = await p.evaluate(([i, q]) => window.__guide.render(i, { quality: q }), [id, .8]); if (!url.startsWith('data:image/webp')) throw new Error(id); const bytes = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(root, 'little-city/public/guide', id + '.webp'), bytes); console.log(id, (bytes.length / 1024).toFixed(1) + ' KB'); }
  } finally { await b.close(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
