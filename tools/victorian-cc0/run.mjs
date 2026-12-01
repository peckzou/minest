import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(new URL(import.meta.url).pathname);
// THREE_DIR: a three.js ≥ 0.150 package (build/ and examples/jsm/); POLYHAVEN: the downloaded models (README.md)
const THREE_DIR = (process.env.THREE_DIR || path.join(HERE, '../../node_modules/three')).replace(/\/?$/, '/');
const MAP = { '/three/': THREE_DIR, '/ph/': (process.env.POLYHAVEN || path.join(HERE, 'polyhaven')).replace(/\/?$/, '/'), '/': HERE + '/' };
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.route('http://gen.local/**', async (route) => {
  const u = new URL(route.request().url()).pathname; const k = Object.keys(MAP).find(k => u.startsWith(k));
  const f = MAP[k] + decodeURIComponent(u.slice(k.length)); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf ' + u });
  route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
});
fs.writeFileSync(path.join(HERE, 'index.html'), '<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><body></body>');
await p.goto('http://gen.local/index.html');
if (process.env.DUMP) {   // once, from the old model (needs /orig/ → its folder): names, transforms, sizes only const j = await p.evaluate(async () => { const m = await import('/gen.mjs'); return JSON.stringify(await m.dumpLayout()); }); fs.writeFileSync(path.join(HERE, 'layout.json'), j); console.log('layout.json', j.length); await b.close(); process.exit(0); }
for (const [tex, name] of (process.env.OUT ? JSON.parse(process.env.OUT) : [[1024, 'victorian_study_cc0.glb'], [512, 'victorian_study_cc0_1k.glb']])) {
  const r = await p.evaluate(async (tex) => { const m = await import('/gen.mjs'); const { bin, report } = await m.build(tex); const u8 = new Uint8Array(bin); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return { b64: btoa(s), report }; }, tex);
  fs.writeFileSync(path.join(process.env.OUT_DIR || HERE, name), Buffer.from(r.b64, 'base64')); console.log(name, (fs.statSync(path.join(process.env.OUT_DIR || HERE, name)).size / 1e6).toFixed(2) + ' MB'); r.report.forEach(x => console.log('  ' + x));
}
console.log('errors', errs.length, errs.slice(0, 5));
await b.close();
