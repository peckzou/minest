/* The little city's versions of every model of the Magical Backpack's Index (My World's 3D library, MinestAssets3D: buildings,
   objects, interiors, worlds, islands, centre styles). Nothing is drawn by hand: each model is built by its own builder, baked to
   one mesh, brought to the town's manner — its pastel range, its surface patterns (glass, metal, glow), one ink outline a part —
   thinned to what a town can carry, and packed small.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/little-city/backpack-models.cjs [--only id,id]
   Writes little-city/public/models/<id>.bin, sheets/<n>.webp (the shelf's pictures, 10 × 10 of 96 px) and index.json; then rebuild.
   A .bin: u16 vertices, u16 triangles, u8 parts, u8 0 · vertices x y z as u8 over the model's longest side · for each part
   u8 r g b, u8 pattern, u16 triangles · u16 indices. Little-endian. (src/minest/models.ts reads it.)
   A part is also told what it is, by its colour, shape and place, so the town can move it: foliage (LEAVES, which the town's wind
   and autumn reach), water lying flat (WATER), panes (GLASS: they light one by one at night), cloth that hangs (CLOTH, 21). A wheel
   of sails is put last and index.json says so: w: [first part, axis (0 x, 2 z), hub x, y, z]. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), out = path.join(root, 'little-city/public/models');
const only = (process.argv[process.argv.indexOf('--only') + 1] || '').split(',').filter(Boolean); if (!process.argv.includes('--only')) only.length = 0;

/* in the page: o is the model (its builder's THREE may be an older one: T0), kind says how much of it a town can carry */
function convert(o, kind, T0, name) {
  const T = window.MinestAssets3D.three, BUDGET = { object: 700, building: 1500, diorama: 1500, subisland: 1300, world: 1500, center: 1500 }[kind];
  o.updateMatrixWorld(true); const old = !!T0 && T0 !== T, AVG = new Map();
  const avg = im => { if (!im) return null; if (AVG.has(im)) return AVG.get(im); let r = null; try { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 4, 4); const d = x.getImageData(0, 0, 4, 4).data; let n = 0, s = [0, 0, 0]; for (let i = 0; i < 64; i += 4) if (d[i + 3] > 60) { n++; for (let k = 0; k < 3; k++) s[k] += d[i + k]; } r = n ? s.map(v => v / n / 255) : null; } catch (e) {} AVG.set(im, r); return r; };   // a texture is drawn as its one colour
  const NONE = 0, GLASS = 7, METAL = 22, GLOW = 25, parts = [], v = new T.Vector3(), seen = m => { for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; };
  const pastel = c => {   // the town's range: nothing near black, nothing neon; hue kept
    const h = {}; c.getHSL(h, T.SRGBColorSpace); const l = .28 + .63 * Math.pow(h.l, .85), s = Math.min(.64, h.s * (.82 - .2 * Math.abs(h.l - .5))); const k = new T.Color().setHSL(h.h, s, Math.min(.96, l), T.SRGBColorSpace).convertLinearToSRGB(); return [k.r, k.g, k.b].map(x => Math.max(0, Math.min(255, Math.round(x * 255))));
  };
  o.traverse(m => {
    if (!m.isMesh || !seen(m) || !m.geometry.attributes.position) return; const g = m.geometry, P = g.attributes.position, I = g.index, mats = Array.isArray(m.material) ? m.material : [m.material], groups = g.groups.length && mats.length > 1 ? g.groups : [{ start: 0, count: I ? I.count : P.count, materialIndex: 0 }];
    for (const gr of groups) {
      const mt = mats[gr.materialIndex] || mats[0]; if (!mt || mt.visible === false || (mt.transparent && mt.opacity < .12)) continue;
      const c = new T.Color(); const raw = mt.color || { r: 1, g: 1, b: 1 }; if (old) c.setRGB(raw.r, raw.g, raw.b, T.SRGBColorSpace); else c.setRGB(raw.r, raw.g, raw.b); const tx = mt.map && avg(mt.map.image); if (tx) { const k = new T.Color().setRGB(...tx, T.SRGBColorSpace); c.r *= k.r; c.g *= k.g; c.b *= k.b; }
      const em = mt.emissive && mt.emissive.r + mt.emissive.g + mt.emissive.b > .25 && (mt.emissiveIntensity === undefined || mt.emissiveIntensity > .25);
      if (em) c.lerp(new T.Color().setRGB(mt.emissive.r, mt.emissive.g, mt.emissive.b), .5); const pat = em ? GLOW : mt.transparent && mt.opacity < .75 ? GLASS : (mt.metalness || 0) > .55 ? METAL : NONE, VC = mt.vertexColors && g.attributes.color, byCol = new Map(), im = new T.Matrix4(), copies = m.isInstancedMesh ? m.count : 1;
      for (let n = 0; n < copies; n++) { const mw = m.isInstancedMesh ? (m.getMatrixAt(n, im), im.clone().premultiply(m.matrixWorld)) : m.matrixWorld;
      for (let i = gr.start; i < Math.min(gr.start + gr.count, I ? I.count : P.count) - 2; i += 3) { const t = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(mw); t.push([v.x, v.y, v.z]); } if (mw.determinant() < 0) t.reverse(); let ck = ''; if (VC) { const q = I ? I.getX(i) : i; ck = [VC.getX(q), VC.getY(q), VC.getZ(q)].map(x => Math.round(x * 10)).join(); } if (!byCol.has(ck)) byCol.set(ck, []); byCol.get(ck).push(t); } }
      for (const [ck, tri] of byCol) { const cc = c.clone(); if (ck) { const k = new T.Color(), q = ck.split(',').map(x => x / 10); if (old) k.setRGB(...q, T.SRGBColorSpace); else k.setRGB(...q); cc.r *= k.r; cc.g *= k.g; cc.b *= k.b; }
      const box = new T.Box3(); tri.forEach(t => t.forEach(p => box.expandByPoint(v.set(...p)))); if (tri.length) parts.push({ rgb: pastel(cc), pat, tri, size: box.getSize(new T.Vector3()).length(), cz: box.getCenter(new T.Vector3()).toArray() }); }
    }
  });
  const whole = new T.Box3(); parts.forEach(p => p.tri.forEach(t => t.forEach(q => whole.expandByPoint(v.set(...q))))); const ws = whole.getSize(new T.Vector3()), W = Math.max(ws.x, ws.y, ws.z);
  for (const p of parts) {   // what it is
    const b = new T.Box3(); p.tri.forEach(t => t.forEach(q => b.expandByPoint(v.set(...q)))); const s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), dx = s.x / W, dy = s.y / W, dz = s.z / W, up = (c.y - whole.min.y) / Math.max(ws.y, 1e-6), h = {}; new T.Color().setRGB(p.rgb[0] / 255, p.rgb[1] / 255, p.rgb[2] / 255, T.SRGBColorSpace).getHSL(h, T.SRGBColorSpace); const hue = h.h * 360; p.box = [dx, dy, dz]; p.mid = [0, 1, 2].map(i => (c.getComponent(i) - whole.getCenter(new T.Vector3()).getComponent(i)) / W); p.up = up;
    if (p.pat !== NONE && p.pat !== GLASS) continue; const thin = Math.min(dx, dz), wide = Math.max(dx, dz), big = kind !== 'object' && kind !== 'fixture';
    if (hue > 165 && hue < 225 && h.s > .28 && dy < .035 && wide > .12 && up < .55) p.pat = 11;
    else if (p.pat === NONE && hue > 70 && hue < 168 && h.s > .16 && dy > .025 && dy > wide * .3 && wide < .5 && (!big || up > .02) && p.tri.length > 6) p.pat = 17;
    else if (big && thin < .03 && dy > .012 && dy < .16 && wide < .16 && ((hue > 180 && hue < 260 && h.s > .12) || h.l < .42 && h.s < .35 || (hue > 38 && hue < 62 && h.s > .4 && h.l > .6))) p.pat = GLASS;
    else if (p.pat === NONE && thin < .02 && dy > .03 && wide > .03 && wide < .22 && up > (big ? .5 : .35) && h.s > .42) p.pat = 21;
  }
  let wheel = null; if (/windmill|wind turbine|water ?wheel|风车/i.test(name || '') && !/universe|forge/i.test(name || '')) {   // sails: thin things far out on one face, in a plane, about a hub
    for (const ax of [0, 2]) for (const sg of [1, -1]) { const L2 = parts.filter(p => p.box[ax] < .16 && p.mid[ax] * sg > .06 && p.up > .2 && Math.max(p.box[2 - ax], p.box[1]) > .12 && Math.max(p.box[2 - ax], p.box[1]) < .95 && p.box[ax] < Math.max(p.box[2 - ax], p.box[1]) * .45 && p.pat !== 11); if (L2.length >= 2 && (!wheel || L2.length > wheel.L.length)) { const hub = [0, 1, 2].map(i => L2.reduce((n, p) => n + p.mid[i], 0) / L2.length); wheel = { L: new Set(L2), ax, hub }; } }
    if (wheel) parts.forEach(p => { if (!wheel.L.has(p) && Math.hypot(...p.mid.map((x, i) => x - wheel.hub[i])) < .09 && Math.max(...p.box) < .16) wheel.L.add(p); p.wheel = wheel.L.has(p) ? 1 : 0; });
  }
  const bx = new T.Box3(); parts.forEach(p => p.tri.forEach(t => t.forEach(q => bx.expandByPoint(v.set(...q))))); const size = bx.getSize(new T.Vector3()), big = Math.max(size.x, size.y, size.z), diag = size.length();
  if (!old) o.traverse(c => { if (c.geometry) c.geometry.dispose(); });
  let list = parts, total = () => list.reduce((n, p) => n + p.tri.length, 0);
  // 1: the smallest things go first, as a drawing leaves them out; 2: the rest is thinned on a grid that coarsens
  for (let cut = .012; total() > BUDGET * 2.2 && cut < .09; cut *= 1.25) list = parts.filter(p => p.size > diag * cut);
  const build = cells => {
    const q = cells, at = p => [0, 1, 2].map(i => Math.round((p[i] - bx.min.getComponent(i)) / big * q) / q), V = [], key = new Map(), P2 = [];
    const merged = new Map();   // parts of one colour and place share a part: fewer outlines, fewer records
    for (const p of list) { const k = p.rgb.map(x => x >> 3).join() + p.pat + (p.wheel ? 'w' : '') + '|' + p.cz.map((c, i) => Math.round((c - bx.min.getComponent(i)) / big * 4)).join(); if (!merged.has(k)) merged.set(k, { rgb: p.rgb, pat: p.pat, wheel: p.wheel || 0, tri: [] }); merged.get(k).tri.push(...p.tri); }
    for (const p of merged.values()) { const ids = [], dup = new Set();
      for (const t of p.tri) { const a = t.map(x => at(x).map(y => Math.round(y * 255))), k = a.map(x => x.join()); if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
        const u = [0, 1, 2].map(i => a[1][i] - a[0][i]), w = [0, 1, 2].map(i => a[2][i] - a[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1) continue;
        const s = [...k].sort().join('|') + (n[0] + n[1] * 2 + n[2] * 3 > 0); if (dup.has(s)) continue; dup.add(s);
        for (let i = 0; i < 3; i++) { if (!key.has(k[i])) { key.set(k[i], V.length / 3); V.push(...a[i]); } ids.push(key.get(k[i])); } }
      if (ids.length) P2.push({ rgb: p.rgb, pat: p.pat, wheel: p.wheel, ids }); }
    P2.sort((a, b) => a.wheel - b.wheel);
    return { V, P2, n: P2.reduce((n, p) => n + p.ids.length / 3, 0) };
  };
  let cells = 255, r = build(cells); while (r.n > BUDGET && cells > 14) { cells = Math.floor(cells * (cells > 96 ? .6 : .86)); r = build(cells); }
  while (r.V.length / 3 > 65000 || r.P2.length > 250) { r.P2.sort((a, b) => b.ids.length - a.ids.length); r.P2.length = Math.min(250, r.P2.length); r.P2.sort((a, b) => a.wheel - b.wheel); break; }
  const nt = r.P2.reduce((n, p) => n + p.ids.length / 3, 0), nv = r.V.length / 3, buf = new DataView(new ArrayBuffer(6 + nv * 3 + r.P2.length * 6 + nt * 6)); let at = 0;
  buf.setUint16(0, nv, true); buf.setUint16(2, nt, true); buf.setUint8(4, r.P2.length); at = 6; for (const x of r.V) buf.setUint8(at++, x);
  for (const p of r.P2) { p.rgb.forEach(x => buf.setUint8(at++, x)); buf.setUint8(at++, p.pat); buf.setUint16(at, p.ids.length / 3, true); at += 2; } for (const p of r.P2) for (const i of p.ids) { buf.setUint16(at, i, true); at += 2; }
  let s = ''; const b8 = new Uint8Array(buf.buffer); for (let i = 0; i < b8.length; i += 8192) s += String.fromCharCode(...b8.subarray(i, i + 8192));
  return { bin: btoa(s), size: [size.x, size.y, size.z].map(x => +(x / big).toFixed(3)), w: wheel && r.P2.some(p => p.wheel) ? [r.P2.findIndex(p => p.wheel), wheel.ax, ...wheel.hub.map((x, i) => +(i === 1 ? x + size.y / big / 2 : x).toFixed(3))] : undefined, pats: r.P2.reduce((o, p) => (o[p.pat] = (o[p.pat] || 0) + 1, o), {}), from: parts.reduce((n, p) => n + p.tri.length, 0), tris: nt, parts: r.P2, V: r.V };
}
function picture(r) {   // one slot of a sheet: the packed model itself, flat colour and ink
  const T = window.MinestAssets3D.three; window.__R = window.__R || (() => { const c = document.createElement('canvas'), g = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); g.setSize(192, 192, false); return { c, g }; })();
  const scene = new T.Scene(); scene.add(new T.HemisphereLight(0xffffff, 0xd9cfc0, 2.4)); const sun = new T.DirectionalLight(0xfff3dc, 1.1); sun.position.set(3, 6, 4); scene.add(sun); const grp = new T.Group(); scene.add(grp);
  for (const p of r.parts) { const pos = new Float32Array(p.ids.length * 3); p.ids.forEach((id, i) => { for (let k = 0; k < 3; k++) pos[i * 3 + k] = r.V[id * 3 + k] / 255; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.computeVertexNormals(); const c = new T.Color().setRGB(p.rgb[0] / 255, p.rgb[1] / 255, p.rgb[2] / 255, T.SRGBColorSpace); grp.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: p.pat === 7, opacity: p.pat === 7 ? .75 : 1 }))); grp.add(new T.LineSegments(new T.EdgesGeometry(g, 34), new T.LineBasicMaterial({ color: 0x3a2f2a, transparent: true, opacity: .75 }))); }
  const bx = new T.Box3().setFromObject(grp), c = bx.getCenter(new T.Vector3()), cam = new T.OrthographicCamera(-1, 1, 1, -1, .01, 20); cam.position.copy(c).add(new T.Vector3(4, 3.2, 4)); cam.lookAt(c); cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse; let h = 0;
  for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const z of [bx.min.z, bx.max.z]) { const q = new T.Vector3(x, y, z).applyMatrix4(inv); h = Math.max(h, Math.abs(q.x), Math.abs(q.y)); } h *= 1.06; cam.left = cam.bottom = -h; cam.right = cam.top = h; cam.updateProjectionMatrix();
  window.__R.g.render(scene, cam); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
}
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle'] });
  try {
    const p = await b.newPage(); p.on('pageerror', e => console.error(e.message.slice(0, 200))); await p.goto('about:blank');
    await p.addScriptTag({ content: fs.readFileSync(path.join(root, 'tools/myworld3/dist/assets3d-lib6.js'), 'utf8') });
    await p.addScriptTag({ content: 'window.convert = ' + convert + ';window.picture = ' + picture + ';window.sheet=null;' });
    const cat = await p.evaluate(() => { const L = window.MinestAssets3D, o = {}; for (const k of ['building', 'object', 'diorama', 'subisland', 'world', 'center']) o[k] = L.catalog[k].map(e => ({ id: e.id, name: e.name, sub: e.subtitle || '', cat: e.category || '' })); return o; });
    if (!only.length) fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'sheets'), { recursive: true });
    const list = [], failed = [], pats = {}, wheels = []; let bytes = 0, from = 0, tris = 0;
    const all = Object.keys(cat).flatMap(k => cat[k].map(e => ({ ...e, kind: k }))).filter(e => !only.length || only.includes(e.id));
    for (let i = 0; i < all.length; i++) {
      const e = all[i], slot = list.length;
      const r = await p.evaluate(([e, slot]) => { try { const r = window.convert(window.MinestAssets3D.object(e.id), e.kind, null, e.name + ' ' + e.sub); if (!r.tris) return { err: 'empty' }; if (slot % 100 === 0) { window.sheet = document.createElement('canvas'); window.sheet.width = window.sheet.height = 960; } window.picture(r); const x = window.sheet.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(window.__R.c, slot % 10 * 96, Math.floor(slot % 100 / 10) * 96, 96, 96); return { bin: r.bin, size: r.size, w: r.w, pats: r.pats, from: r.from, tris: r.tris }; } catch (x) { return { err: String(x.message).slice(0, 120) }; } }, [e, slot]);
      if (r.err) { failed.push(e.id + ': ' + r.err); continue; }
      const buf = Buffer.from(r.bin, 'base64'); fs.writeFileSync(path.join(out, e.id + '.bin'), buf); bytes += buf.length; from += r.from; tris += r.tris; list.push({ id: e.id, k: e.kind, n: e.name, s: e.sub, c: e.cat, d: r.size, ...(r.w ? { w: r.w } : {}) }); for (const k in r.pats) pats[k] = (pats[k] || 0) + 1; if (r.w) wheels.push(e.name);
      if (list.length % 100 === 0 || i === all.length - 1) { const url = await p.evaluate(() => window.sheet.toDataURL('image/webp', .82)); fs.writeFileSync(path.join(out, 'sheets', Math.floor((list.length - 1) / 100) + '.webp'), Buffer.from(url.split(',')[1], 'base64')); }
    }
    /* the backpack's own furniture and display machines: from the app's page, where their builders are */
    if (!only.length) {
      const server = await require('../visual-engine/serve.cjs')(0), q = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
      await q.goto('http://127.0.0.1:' + server.address().port + '/iphone.html', { waitUntil: 'load', timeout: 240000 }); await q.waitForTimeout(5000);
      await q.addScriptTag({ content: 'window.__was=window.MinestAssets3D;' }); await q.addScriptTag({ content: fs.readFileSync(path.join(root, 'tools/myworld3/dist/assets3d-lib6.js'), 'utf8') });
      await q.addScriptTag({ content: 'window.convert = ' + convert + ';window.picture = ' + picture + ';' });
      const fx = await q.evaluate(async () => { const T = window.__T = await Minest3D.backpack(); window.__fx = {}; const L = MinestBackpack.catalog({ THREE: T, functionObjects: () => [], placed: () => [] }).filter(i => /^(fx|mc):/.test(i.key)); for (const i of L) try { const m = MinestBackpack.model(T, i.key.startsWith('mc:') ? Object.assign({ kind: 'machine' }, i.spec) : { kind: i.spec.kind }); window.__fx[i.key] = m && m.group; } catch (e) {} await new Promise(r => setTimeout(r, 12000)); return L.map(i => ({ key: i.key, name: i.name, en: i.en || '' })); });
      let k = list.length - list.length % 100, sheetOf = -1;
      for (const e of fx) {
        const id = 'bp-' + e.key.replace(/[^a-z0-9]+/gi, '-').toLowerCase(), slot = list.length;
        const r = await q.evaluate(([e, slot, first]) => { try { const g = window.__fx[e.key]; if (!g) return { err: 'no model' }; const r = window.convert(g, 'object', window.__T, e.name); if (!r.tris) return { err: 'empty' }; if (first || slot % 100 === 0) { window.sheet = document.createElement('canvas'); window.sheet.width = window.sheet.height = 960; } window.picture(r); const x = window.sheet.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(window.__R.c, slot % 10 * 96, Math.floor(slot % 100 / 10) * 96, 96, 96); return { bin: r.bin, size: r.size, w: r.w, pats: r.pats, from: r.from, tris: r.tris }; } catch (x) { return { err: String(x.message).slice(0, 120) }; } }, [e, slot, sheetOf < 0]);
        if (r.err) { failed.push(e.key + ': ' + r.err); continue; } if (sheetOf < 0) { sheetOf = 0; }
        const buf = Buffer.from(r.bin, 'base64'); fs.writeFileSync(path.join(out, id + '.bin'), buf); bytes += buf.length; from += r.from; tris += r.tris; list.push({ id, k: 'fixture', n: e.en || e.name, s: e.name, c: e.key.startsWith('mc:') ? 'Display machines' : 'Furniture and display', d: r.size });
        if (list.length % 100 === 0 || e === fx[fx.length - 1]) { const f = path.join(out, 'sheets', Math.floor((list.length - 1) / 100) + '.webp'), url = await q.evaluate(async under => { if (under) { const im = new Image(); im.src = under; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 960; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.drawImage(window.sheet, 0, 0); return c.toDataURL('image/webp', .82); } return window.sheet.toDataURL('image/webp', .82); }, fs.existsSync(f) ? 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64') : ''); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); }
      }
      server.close();
    }
    if (!only.length) fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ v: 1, list }) + '\n');
    console.log(list.length, 'models,', (bytes / 1048576).toFixed(1) + ' MB,', from, '→', tris, 'triangles; models with leaves', pats[17], 'water', pats[11], 'panes', pats[7], 'glow', pats[25], 'cloth', pats[21], 'wheels', wheels.join(', '), '; failed', failed.length, failed.slice(0, 5));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
