// Minest · the Victorian Study rebuilt from original + CC0 parts (2026-12-01).
// The Fox Dev model is read only for each root part's name, transform and size (so Spatial Home's layout keeps working);
// nothing of its geometry or textures is copied. Furniture: Poly Haven (CC0). Shell, bookcases, books, fireplace: made here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const say = (m) => { window.__log = (window.__log || []).concat([m]); };
const L = new GLTFLoader();
const load = (u) => new Promise((ok, no) => L.load(u, ok, undefined, no));

// ---------------------------------------------------------------- procedural textures (our own)
let seed = 1201; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData.mimeType = 'image/jpeg'; t.anisotropy = 4; return t;
}
function woodTex(base, dark, light) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {               // grain along the length (v)
      const x = rnd() * w, a = 0.04 + rnd() * 0.09, wd = 0.6 + rnd() * 2.4;
      g.strokeStyle = (rnd() < 0.6 ? dark : light).replace('A', a.toFixed(3)); g.lineWidth = wd; g.beginPath();
      let px = x; g.moveTo(px, 0);
      for (let y = 0; y <= h; y += 16) { px += (rnd() - 0.5) * 2.2; g.lineTo(px, y); }
      g.stroke();
    }
  });
}
const WOOD = woodTex('#4a2416', 'rgba(25,10,5,A)', 'rgba(140,72,40,A)');          // mahogany
const WOOD_L = woodTex('#6b3a22', 'rgba(40,18,8,A)', 'rgba(170,100,60,A)');
const DAMASK = canvasTex(512, 512, (g, w, h) => {                                 // deep green damask, our own motif
  g.fillStyle = '#23392c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(170,150,90,0.22)'; g.fillStyle = 'rgba(150,130,80,0.13)'; g.lineWidth = 3;
  const motif = (cx, cy, s) => {
    g.beginPath(); g.moveTo(cx, cy - s);
    g.bezierCurveTo(cx + s * 0.9, cy - s * 0.5, cx + s * 0.55, cy + s * 0.35, cx, cy + s);
    g.bezierCurveTo(cx - s * 0.55, cy + s * 0.35, cx - s * 0.9, cy - s * 0.5, cx, cy - s); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx, cy, s * 0.22, 0, Math.PI * 2); g.stroke();
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy + s * 0.2); g.quadraticCurveTo(cx + d * s * 0.8, cy + s * 0.1, cx + d * s * 0.7, cy - s * 0.55); g.stroke(); }
  };
  for (const [x, y] of [[128, 128], [384, 384], [384, -128], [-128, 384], [384, 128 + 512], [128 + 512, 384]]) motif(x, y, 92);
  motif(128, 640, 92); motif(640, 128, 92);
});
const PARQUET = canvasTex(512, 512, (g, w, h) => {                               // herringbone oak
  g.fillStyle = '#5b3a22'; g.fillRect(0, 0, w, h);
  const L2 = 128, W2 = 32;
  for (let r = -2; r < 12; r++) for (let c = -2; c < 12; c++) {
    const x = c * W2 * 2 + (r % 2) * W2, y = r * L2 / 2;
    for (const k of [0, 1]) {
      g.save(); g.translate(x + k * W2, y); g.rotate(k ? -Math.PI / 4 : Math.PI / 4);
      const t = 70 + rnd() * 35; g.fillStyle = `rgb(${t + 40},${t * 0.62 + 10},${t * 0.36})`; g.fillRect(0, 0, L2 * 0.7, W2 * 0.95);
      g.strokeStyle = 'rgba(30,15,6,0.55)'; g.lineWidth = 2; g.strokeRect(0, 0, L2 * 0.7, W2 * 0.95); g.restore();
    }
  }
});
const PLASTER = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8cdb6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? 90 : 255},${rnd() < 0.5 ? 80 : 250},70,0.05)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });
const MARBLE = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#ece6dc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(120,110,100,${0.05 + rnd() * 0.12})`; g.lineWidth = 0.5 + rnd() * 2; g.beginPath(); let x = rnd() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (rnd() - 0.5) * 40; y += 20 + rnd() * 30; g.lineTo(x, y); } g.stroke(); }
});

const M = {
  wood: new THREE.MeshStandardMaterial({ name: 'MinestVic_Wood', map: WOOD, roughness: 0.55, metalness: 0 }),
  woodL: new THREE.MeshStandardMaterial({ name: 'MinestVic_WoodLight', map: WOOD_L, roughness: 0.6, metalness: 0 }),
  paper: new THREE.MeshStandardMaterial({ name: 'MinestVic_Wallpaper', map: DAMASK, roughness: 0.85, metalness: 0 }),
  floor: new THREE.MeshStandardMaterial({ name: 'MinestVic_Parquet', map: PARQUET, roughness: 0.45, metalness: 0 }),
  plaster: new THREE.MeshStandardMaterial({ name: 'MinestVic_Plaster', map: PLASTER, roughness: 0.9, metalness: 0 }),
  marble: new THREE.MeshStandardMaterial({ name: 'MinestVic_Marble', map: MARBLE, roughness: 0.3, metalness: 0 }),
  brass: new THREE.MeshStandardMaterial({ name: 'MinestVic_Brass', color: 0xb08a3e, roughness: 0.35, metalness: 0.9 }),
  soot: new THREE.MeshStandardMaterial({ name: 'MinestVic_Firebox', color: 0x16110e, roughness: 0.95, metalness: 0 }),
  rug: new THREE.MeshStandardMaterial({ name: 'Mat_Victorian_Rug', color: 0x7a2a22, roughness: 0.95, metalness: 0 }),
};

// a box whose UVs are in metres (texture repeats every `tile` m), the grain along the box's longest side
function box(x0, y0, z0, x1, y1, z1, mat, tile = 1) {
  const sx = Math.abs(x1 - x0), sy = Math.abs(y1 - y0), sz = Math.abs(z1 - z0);
  const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    let w, h; if (ax > 0.5) { w = sz; h = sy; } else if (ay > 0.5) { w = sx; h = sz; } else { w = sx; h = sy; }
    let u = uv.getX(i) * w / tile, v = uv.getY(i) * h / tile;
    if (w > h) { const t = u; u = v; v = t; }          // grain runs along the long side
    uv.setXY(i, u, v);
  }
  const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m;
}

// ---------------------------------------------------------------- the NW quadrant (model space), from the measured planes
const SHELF = [[0.19, 0.34], [1.12, 1.21], [1.98, 2.07], [2.85, 2.94]], TOP = [3.62, 3.72], CORN = [3.72, 3.97], ROOF = 6.31;
function bookcaseRun(along, from, to, uprights, back, front, mats) {
  // along 'z' (west wall: x back→front) or 'x' (north wall: z back→front); uprights: [[a,b],…] positions along the run
  const g = new THREE.Group();
  const B = (a0, y0, a1, y1, d0, d1, m, tile) => along === 'z' ? box(d0, y0, a0, d1, y1, a1, m, tile) : box(a0, y0, d0, a1, y1, d1, m, tile);
  const lo = Math.min(from, to), hi = Math.max(from, to), dir = back < front ? 1 : -1;
  g.add(B(lo, 0, hi, TOP[1], back, back + dir * 0.06, mats.back, 1.2));                         // back panel
  g.add(B(lo, 0, hi, 0.19, back, front + dir * 0.02, mats.wood, 1.5));                         // plinth
  uprights.forEach(([a, b]) => g.add(B(Math.min(a, b), 0.19, Math.max(a, b), TOP[1], back, front, mats.wood, 1.5)));
  const bays = []; const ups = uprights.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort((p, q) => p[0] - q[0]);
  for (let i = 0; i + 1 < ups.length; i++) bays.push([ups[i][1], ups[i + 1][0]]);
  bays.forEach(([a0, a1]) => SHELF.forEach(([y0, y1]) => g.add(B(a0, y0, a1, y1, back, front - dir * 0.02, mats.wood, 1.5))));
  g.add(B(lo, TOP[0], hi, TOP[1], back, front, mats.wood, 1.5));                                // top board
  g.add(B(lo, CORN[0], hi, CORN[0] + 0.1, back, front + dir * 0.12, mats.wood, 1.5));           // cornice, stepped out
  g.add(B(lo, CORN[0] + 0.1, hi, CORN[1], back, front + dir * 0.2, mats.wood, 1.5));
  return g;
}
function quadrant() {
  const q = new THREE.Group();
  q.add(box(-8.85, -0.05, -8.85, 0, 0.0, 0, M.floor, 1.6));                                     // floor quarter (parquet)
  // west wall: back x −8.85, front −8.36; uprights along z (measured)
  q.add(bookcaseRun('z', -0.11, -8.52, [[-0.11, -0.23], [-1.96, -2.19], [-3.94, -4.17], [-5.90, -6.13], [-7.88, -8.52]], -8.85, -8.36, { wood: M.wood, back: M.woodL }));
  // north wall: back z −8.52, front −7.99; uprights along x
  q.add(bookcaseRun('x', -0.43, -8.85, [[-0.43, -0.59], [-2.22, -2.37], [-4.24, -4.39], [-6.25, -6.40], [-8.03, -8.85]], -8.52, -7.99, { wood: M.wood, back: M.woodL }));
  // the walls above: wainscot rail, damask panels, frieze
  for (const w of ['W', 'N']) {
    const P = (y0, y1, m, d, tile) => w === 'W' ? box(-8.85, y0, -8.52, -8.85 + d, y1, 0, m, tile) : box(-8.85, y0, -8.52, 0, y1, -8.52 + d, m, tile);
    q.add(P(CORN[1], ROOF, M.paper, 0.03, 1.4));
    q.add(P(CORN[1], CORN[1] + 0.12, M.wood, 0.08, 1.5));                                        // rail above the cornice
    q.add(P(ROOF - 0.34, ROOF - 0.18, M.plaster, 0.14, 1));                                        // frieze
    q.add(P(ROOF - 0.18, ROOF, M.plaster, 0.26, 1));                                               // crown
  }
  return q;
}

// ---------------------------------------------------------------- fitting a model into an original part's size
function localBox(root) {
  const c = root.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.set(1, 1, 1); c.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(c);
}
function fit(model, target, opts = {}) {
  const g = new THREE.Group(); const m = model.clone(true); if (opts.ry) m.rotation.y = opts.ry; g.add(m); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), t = target.getSize(new THREE.Vector3());
  const k = opts.by === 'min' ? Math.min(t.x / s.x, t.y / s.y, t.z / s.z) : opts.by === 'xz' ? Math.min(t.x / s.x, t.z / s.z) : t.y / s.y;
  m.scale.multiplyScalar(k * (opts.k || 1)); g.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(g), c2 = b2.getCenter(new THREE.Vector3()), tc = target.getCenter(new THREE.Vector3());
  m.position.x += tc.x - c2.x; m.position.z += tc.z - c2.z; m.position.y += (opts.top ? target.max.y - b2.max.y : target.min.y - b2.min.y);
  return g;
}
// one shared atlas of book spines (our own): 2 m of books across, gold bands, the page edge on top
const SPINES = canvasTex(1024, 256, (g, w, h) => {
  const cols = ['#5b1f1a', '#1f3a2b', '#2a2c4a', '#6a4a1c', '#3d1d2e', '#4a3a2a', '#7a5a2a', '#24364a', '#3a1410', '#183028'];
  let x = 0;
  while (x < w) {
    const bw = 10 + rnd() * 22, top = rnd() * 0.14 * h, c = cols[(rnd() * cols.length) | 0];
    g.fillStyle = '#a8977a'; g.fillRect(x, 0, bw, h);                          // the page edge shows where the book is short
    g.fillStyle = c; g.fillRect(x, top, bw - 1, h - top);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + bw - 2, top, 2, h - top);   // the gap between books
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 1, top, 2, h - top);
    g.fillStyle = 'rgba(214,176,92,0.85)';
    const bands = 1 + ((rnd() * 3) | 0);
    for (let i = 0; i < bands; i++) { const y = top + (h - top) * (0.12 + i * 0.1); g.fillRect(x + 1, y, bw - 3, 2.5); }
    if (rnd() < 0.6) g.fillRect(x + bw * 0.25, top + (h - top) * 0.5, bw * 0.45, 5);   // a title plate
    x += bw;
  }
});
const BOOKM = new THREE.MeshStandardMaterial({ name: 'MinestVic_Books', map: SPINES, roughness: 0.7, metalness: 0.05 });
const PAGES = new THREE.MeshStandardMaterial({ name: 'MinestVic_Pages', color: 0xd9ccae, roughness: 0.9 });
function books(target) {                                                                        // blocks of 4–9 books filling a box
  const g = new THREE.Group(), s = target.getSize(new THREE.Vector3()), alongX = s.x >= s.z, len = alongX ? s.x : s.z, depth = alongX ? s.z : s.x;
  let a = 0;
  while (a < len - 0.03) {
    const w = Math.min(len - a, 0.18 + rnd() * 0.26), h = s.y * (0.9 + rnd() * 0.1), d = depth * (0.88 + rnd() * 0.12);
    const geo = new THREE.BoxGeometry(alongX ? w : d, h, alongX ? d : w), uv = geo.attributes.uv, n = geo.attributes.normal;
    const u0 = rnd() * 0.75;                                                                     // where on the 2 m atlas this block starts
    for (let i = 0; i < uv.count; i++) {
      const ny = Math.abs(n.getY(i)); const u = uv.getX(i), v = uv.getY(i);
      if (ny > 0.5) { uv.setXY(i, u0 + 0.002, 0.995); continue; }                                 // top / bottom: page colour from the atlas's top row
      uv.setXY(i, u0 + u * (w / 2), v);
    }
    const m = new THREE.Mesh(geo, BOOKM);
    const p = target.min.clone(); if (alongX) { p.x += a + w / 2; p.z += s.z / 2; } else { p.z += a + w / 2; p.x += s.x / 2; } p.y += h / 2;
    m.position.copy(p); g.add(m); a += w + (rnd() < 0.12 ? 0.03 + rnd() * 0.08 : 0.004);
  }
  return g;
}
const GMARBLE = canvasTex(512, 512, (g, w, h) => {                                  // dark green marble (our own veining)
  g.fillStyle = '#1d3a2e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${200 + rnd() * 55},${220 + rnd() * 35},${200 + rnd() * 40},${0.05 + rnd() * 0.18})`; g.lineWidth = 0.4 + rnd() * 1.8; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 12; k++) { x += (rnd() - 0.4) * 60; y += (rnd() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
});
M.gmarble = new THREE.MeshStandardMaterial({ name: 'MinestVic_GreenMarble', map: GMARBLE, roughness: 0.18, metalness: 0 });
M.iron = new THREE.MeshStandardMaterial({ name: 'MinestVic_Iron', color: 0x1b1917, roughness: 0.6, metalness: 0.6 });
// Fireplace_Base, in its own frame: x across, y up from the floor, z towards the room; the chimney breast's face is at
// z 0.49, the fire (env-glb.js victorianFinish) burns at x 0, y 0.17, z 0.15
function fireplace(target) {
  const g = new THREE.Group(), F = 0.49, x0 = -1.45, x1 = 1.45, top = 1.94;
  const OW = 1.0, OH = 0.98, cz = 0.15;
  g.add(box(-1.25, 0, F, 1.25, 0.06, 0.99, M.gmarble, 1));                                       // hearth slab
  g.add(box(-OW / 2 - 0.05, 0.06, -0.25, OW / 2 + 0.05, 0.1, F, M.iron, 1));                       // firebox floor
  g.add(box(-OW / 2 - 0.05, 0.06, -0.3, OW / 2 + 0.05, OH + 0.12, -0.25, M.soot, 1));              // firebox back
  for (const sx of [-1, 1]) g.add(box(sx * (OW / 2), 0.06, -0.3, sx * (OW / 2 + 0.05), OH + 0.12, F, M.soot, 1));   // its sides
  g.add(box(-OW / 2 - 0.05, OH + 0.06, -0.3, OW / 2 + 0.05, OH + 0.12, F, M.soot, 1));             // its roof
  g.add(box(-OW / 2 - 0.22, 0.06, F, -OW / 2, OH + 0.24, F + 0.04, M.gmarble, 1));                 // marble slips round the opening
  g.add(box(OW / 2, 0.06, F, OW / 2 + 0.22, OH + 0.24, F + 0.04, M.gmarble, 1));
  g.add(box(-OW / 2, OH, F, OW / 2, OH + 0.24, F + 0.04, M.gmarble, 1));
  for (const sx of [-1, 1]) {                                                                      // mahogany pilasters with plinths and capitals
    const a = sx * (OW / 2 + 0.22), b = sx * (OW / 2 + 0.58), lo = Math.min(a, b), hi = Math.max(a, b);
    g.add(box(lo - 0.03, 0.06, F, hi + 0.03, 0.3, F + 0.2, M.wood, 1.5));
    g.add(box(lo, 0.3, F, hi, top - 0.5, F + 0.16, M.wood, 1.5));
    for (let k = 1; k < 4; k++) { const f = lo + (hi - lo) * k / 4; g.add(box(f - 0.008, 0.36, F + 0.16, f + 0.008, top - 0.56, F + 0.165, M.soot, 1)); }   // flutes
    g.add(box(lo - 0.03, top - 0.5, F, hi + 0.03, top - 0.4, F + 0.2, M.wood, 1.5));
  }
  g.add(box(-OW / 2 - 0.58, OH + 0.24, F, OW / 2 + 0.58, top - 0.12, F + 0.14, M.wood, 1.5));       // frieze
  g.add(box(-0.22, OH + 0.36, F + 0.14, 0.22, top - 0.26, F + 0.17, M.brass, 1));                   // a brass plaque in the frieze
  g.add(box(x0 + 0.12, top - 0.12, F - 0.02, x1 - 0.12, top - 0.06, F + 0.32, M.wood, 1.5));        // mantel shelf, two steps
  g.add(box(x0 + 0.05, top - 0.06, F - 0.02, x1 - 0.05, top, F + 0.36, M.wood, 1.5));
  return g;
}
// Fireplace_Wall: the chimney breast up to the ceiling, its face at z +0.76: panelled mahogany, a green marble panel
// behind the mirror, a cornice that runs on from the bookcases'
function chimney(target) {
  const g = new THREE.Group(), b = target, F = b.max.z, X0 = b.min.x, X1 = b.max.x, H = b.max.y;
  g.add(box(X0, 0, b.min.z, X1, H, F - 0.03, M.woodL, 1.2));                                       // the breast
  g.add(box(X0, 0, F - 0.03, X1, 0.2, F, M.wood, 1.5));                                           // skirting
  g.add(box(X0 + 0.25, 2.2, F - 0.03, X1 - 0.25, 3.95, F, M.gmarble, 1.2));                         // marble behind the mirror
  for (const [y0, y1] of [[2.14, 2.2], [3.95, 4.03]]) g.add(box(X0 + 0.2, y0, F - 0.03, X1 - 0.2, y1, F + 0.03, M.wood, 1.5));
  for (const sx of [-1, 1]) g.add(box(sx > 0 ? X1 - 0.25 : X0 + 0.2, 2.14, F - 0.03, sx > 0 ? X1 - 0.2 : X0 + 0.25, 4.03, F + 0.03, M.wood, 1.5));
  g.add(box(X0 - 0.02, CORN[0], F - 0.03, X1 + 0.02, CORN[0] + 0.1, F + 0.12, M.wood, 1.5));          // the bookcases' cornice, carried across
  g.add(box(X0 - 0.02, CORN[0] + 0.1, F - 0.03, X1 + 0.02, CORN[1], F + 0.2, M.wood, 1.5));
  for (const [y0, y1] of [[4.25, 5.85]]) {                                                         // a raised panel above
    g.add(box(X0 + 0.3, y0, F - 0.03, X1 - 0.3, y0 + 0.06, F + 0.02, M.wood, 1.5)); g.add(box(X0 + 0.3, y1 - 0.06, F - 0.03, X1 - 0.3, y1, F + 0.02, M.wood, 1.5));
    g.add(box(X0 + 0.3, y0, F - 0.03, X0 + 0.36, y1, F + 0.02, M.wood, 1.5)); g.add(box(X1 - 0.36, y0, F - 0.03, X1 - 0.3, y1, F + 0.02, M.wood, 1.5));
  }
  return g;
}
// a library ladder (our own): two rails leaning back across the part's depth, round rungs, brass hooks at the top
function ladder(target) {
  const g = new THREE.Group(), b = target, H = b.max.y, W = b.max.x - b.min.x, zf = b.max.z, zb = b.min.z;
  const rail = (x) => { const len = Math.hypot(H, zf - zb), m = box(x - 0.03, -len / 2, -0.035, x + 0.03, len / 2, 0.035, M.woodL, 1.5); m.position.set(x, H / 2, (zf + zb) / 2); m.rotation.x = -Math.atan2(zf - zb, H); m.position.x = 0; const p = new THREE.Group(); p.position.x = x; m.position.set(0, H / 2, (zf + zb) / 2); p.add(m); return p; };
  g.add(rail(b.min.x + 0.06)); g.add(rail(b.max.x - 0.06));
  for (let y = 0.3; y < H - 0.2; y += 0.3) {
    const z = zf - (zf - zb) * (y / H), r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, W - 0.14, 10), M.wood);
    r.rotation.z = Math.PI / 2; r.position.set((b.min.x + b.max.x) / 2, y, z); g.add(r);
  }
  for (const x of [b.min.x + 0.06, b.max.x - 0.06]) g.add(box(x - 0.015, H - 0.08, zb - 0.06, x + 0.015, H, zb + 0.04, M.brass, 1));
  return g;
}
// one mesh per material for a group of boxes (fewer nodes and draw calls)
function merged(group) {
  group.updateMatrixWorld(true); const by = new Map();
  group.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g.index ? g : g); });
  const out = new THREE.Group();
  for (const [mat, gs] of by) { const m = new THREE.Mesh(mergeGeometries(gs.map((g) => g.index ? g : g), false), mat); m.name = (mat.name || 'part').replace(/^MinestVic_/, ''); out.add(m); }
  return out;
}

// ---------------------------------------------------------------- build
export async function build(maxTex) {
  // where each of the 281 parts stands and how big it is (tools/victorian-cc0/layout.json — numbers only)
  const LAYOUT = await (await fetch('/layout.json')).json();
  const PH = {};
  for (const id of ['ArmChair_01', 'Chandelier_02', 'WoodenTable_02', 'brass_vase_02', 'ornate_mirror_01', 'mantel_clock_01']) {
    PH[id] = (await load(`/ph/${id}/${id}_1k.gltf`)).scene;
  }
  // the armchairs in claret velvet: the CC0 chair's own colour map, tinted (legs darken with it)
  PH.ArmChair_01.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(0x9c3b35); o.material.name = 'MinestVic_Armchair'; } });
  const out = new THREE.Scene(); out.name = 'MinestVictorianStudyCC0';
  const QUAD = merged(quadrant()), report = [];
  for (const r of LAYOUT.parts) {
    const n = new THREE.Group(); n.name = r.name; n.position.fromArray(r.p); n.quaternion.fromArray(r.q); n.scale.fromArray(r.s);
    const lb = new THREE.Box3(new THREE.Vector3().fromArray(r.min), new THREE.Vector3().fromArray(r.max)), nm = r.name;
    if (false) report.push(nm + ' local ' + lb.min.toArray().map(v => v.toFixed(2)) + ' → ' + lb.max.toArray().map(v => v.toFixed(2)) + ' scale ' + r.scale.toArray().map(v => v.toFixed(2)));
    let c = null;
    if (/^Quadrant_/.test(nm)) { c = QUAD.clone(true); n.position.set(0, 0, 0); n.scale.set(1, 1, 1); }
    else if (/^Books_\d+$/.test(nm)) c = merged(books(lb));
    else if (/^Armchair_/.test(nm)) c = fit(PH.ArmChair_01, lb, { by: 'min', ry: 0 });
    else if (/^Chandelier_/.test(nm)) c = fit(PH.Chandelier_02, lb, { by: 'min', top: true });
    else if (/^Ladder_/.test(nm)) c = merged(ladder(lb));
    else if (/^Table_/.test(nm)) c = fit(PH.WoodenTable_02, lb, { by: 'min' });
    else if (/^Vase_/.test(nm)) c = fit(PH.brass_vase_02, lb, { by: 'min' });
    else if (nm === 'Fireplace_Mirror') c = fit(PH.ornate_mirror_01, lb, { by: 'min' });
    else if (nm === 'Viola') c = fit(PH.mantel_clock_01, lb, { by: 'min', k: 0.9 });
    else if (nm === 'Fireplace_Base') c = merged(fireplace(lb));
    else if (nm === 'Fireplace_Wall') c = merged(chimney(lb));
    else if (/^Rug_/.test(nm)) c = box(lb.min.x, lb.min.y, lb.min.z, lb.max.x, lb.max.y, lb.max.z, M.rug, 1);
    else if (/^Wall_Pilaster/.test(nm)) c = box(lb.min.x, lb.min.y, lb.min.z, lb.max.x, lb.max.y, lb.max.z, M.wood, 1);
    else if (nm === 'Ceiling_Cap') c = box(lb.min.x, lb.min.y, lb.min.z, lb.max.x, lb.max.y, lb.max.z, M.plaster, 0.5);
    if (!c) { report.push('skipped ' + nm); continue; }
    // the parts the layout takes out by name keep one child (takeMovables clones the node itself)
    const kid = new THREE.Group(); kid.name = nm + '_part'; kid.add(c); n.add(kid);
    out.add(n);
  }
  out.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(out); report.push('bounds ' + all.min.toArray().map(v => v.toFixed(2)) + ' → ' + all.max.toArray().map(v => v.toFixed(2)));
  report.push('roots ' + out.children.length + ' of ' + LAYOUT.parts.length);
  const ex = new GLTFExporter();
  const bin = await new Promise((ok, no) => ex.parse(out, ok, no, { binary: true, onlyVisible: true, maxTextureSize: maxTex }));
  return { bin, report };
}

// once: the part list read from the old model (names, transforms, sizes — no geometry)
export async function dumpLayout() {
  const orig = await load('/orig/victorian_study.glb'), parts = [];
  for (const r of orig.scene.children) { const b = localBox(r); parts.push({ name: r.name, p: r.position.toArray(), q: r.quaternion.toArray(), s: r.scale.toArray(), min: b.min.toArray(), max: b.max.toArray() }); }
  return { note: 'Victorian Study layout: each root part name, transform and local size (tools/victorian-cc0/gen.mjs)', parts };
}
