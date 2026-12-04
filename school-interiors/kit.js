/* School City interiors — the kit: every piece of furniture and building drawn from boxes, cylinders and a few painted
   canvas pieces, in School City's ink-and-pastel manner. No pictures, no models: everything here is made in code.
   A Batch gathers what is drawn into one vertex-coloured mesh, one ink LineSegments, one see-through mesh and one atlas
   mesh (text and glass, all painted on one canvas), so a whole room costs a handful of draw calls. */
import * as THREE from 'three';

export const INK = '#3a2f2a';
const WOOD = '#c99764', DARK = '#8a5d3e', METAL = '#a9b1b8', IRON = '#3d3a38', BRASS = '#d8b45a', GLASS = '#b9d6e6', PAPER = '#fdfaf3', LAMP = '#4f8a5b';
const FONT = "ui-rounded,'SF Pro Rounded','PingFang SC','Hiragino Sans GB',system-ui,sans-serif";

/* ---------------------------------------------------------------- shapes, made once and scaled */
const GEO = new Map(), CLR = new Map();
function shape(key, make, inkAngle) {
  let g = GEO.get(key); if (g) return g;
  const geo = make(), flat = geo.index ? geo.toNonIndexed() : geo;
  if (!flat.attributes.normal) flat.computeVertexNormals();
  const e = inkAngle === false ? null : new THREE.EdgesGeometry(geo, inkAngle || 30).attributes.position.array;
  g = { p: flat.attributes.position.array, n: flat.attributes.normal.array, uv: flat.attributes.uv ? flat.attributes.uv.array : null, e };
  GEO.set(key, g); return g;
}
function prismGeo() {   // a gable: 1 wide (x), 1 high, 1 deep (z), ridge along x at the top
  const v = [[-.5, 0, .5], [.5, 0, .5], [.5, 1, 0], [-.5, 1, 0], [-.5, 0, -.5], [.5, 0, -.5]], t = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [0, 3, 4], [1, 5, 2], [0, 4, 5], [0, 5, 1]], p = [];
  for (const f of t) for (const i of f) p.push(...v[i]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const S = {
  box: () => shape('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (top, bot, seg) => shape(`cyl${top.toFixed(2)}:${bot.toFixed(2)}:${seg}`, () => new THREE.CylinderGeometry(top, bot, 1, seg), 40),
  ball: (seg, th) => shape(`ball${seg}:${th.toFixed(2)}`, () => new THREE.SphereGeometry(1, seg, Math.max(6, seg * .6 | 0), 0, Math.PI * 2, 0, th), false),
  prism: () => shape('prism', prismGeo, 10),
  pyramid: () => shape('pyr', () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, .5, 0), 10),
  plane: () => shape('plane', () => new THREE.PlaneGeometry(1, 1), false),
  oct: () => shape('oct', () => new THREE.OctahedronGeometry(1, 0), 10)
};
export function color(c) { let o = CLR.get(c); if (!o) { o = new THREE.Color(c); CLR.set(c, o); } return o; }
const ink = color(INK);

/* ---------------------------------------------------------------- the atlas: one canvas for every text and pane */
export class Atlas {
  constructor(size = 2048) {
    this.size = size; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size;
    this.x = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.reset();
  }
  reset() { this.x.clearRect(0, 0, this.size, this.size); this.cx = 2; this.cy = 2; this.row = 0; this.memo = new Map(); this.full = false; }
  /* a w×h pixel piece painted by draw(ctx, w, h); the same key is painted once */
  region(key, w, h, draw) {
    if (this.memo.has(key)) return this.memo.get(key);
    w = Math.min(w, this.size - 4); h = Math.min(h, this.size - 4);
    if (this.cx + w > this.size - 2) { this.cx = 2; this.cy += this.row + 2; this.row = 0; }
    if (this.cy + h > this.size - 2) { this.full = true; return this.region0 || (this.region0 = { u0: 0, v0: 1, u1: 0, v1: 1 }); }
    const X = this.x; X.save(); X.translate(this.cx, this.cy); X.beginPath(); X.rect(0, 0, w, h); X.clip(); draw(X, w, h); X.restore();
    const r = { u0: (this.cx + .5) / this.size, u1: (this.cx + w - .5) / this.size, v0: 1 - (this.cy + h - .5) / this.size, v1: 1 - (this.cy + .5) / this.size };
    this.cx += w + 2; this.row = Math.max(this.row, h); this.memo.set(key, r); this.tex.needsUpdate = true; return r;
  }
}
export function wrap(x, text, width, max) {   // words, or characters where there are no spaces
  const parts = String(text || '').match(/[⺀-鿿＀-￯]|[^\s⺀-鿿＀-￯]+\s*/g) || [], lines = []; let line = '';
  for (const p of parts) { if (line && x.measureText(line + p).width > width) { lines.push(line.trim()); line = p; if (lines.length === max) break; } else line += p; }
  if (lines.length < max && line.trim()) lines.push(line.trim()); else if (lines.length === max && line.trim()) lines[max - 1] = lines[max - 1].replace(/.{1,2}$/, '…');
  return lines;
}
function lettering(o) {   // a sign's face: o { text, bg, fg, border, w, h, size }
  return (x, w, h) => {
    x.fillStyle = o.bg || PAPER; x.fillRect(0, 0, w, h);
    if (o.border !== false) { x.strokeStyle = o.fg || INK; x.lineWidth = Math.max(3, h * .05); x.strokeRect(x.lineWidth, x.lineWidth, w - 2 * x.lineWidth, h - 2 * x.lineWidth); }
    let size = o.size || h * .42; x.font = `800 ${size}px ${FONT}`;
    let lines = wrap(x, o.text, w * .86, o.lines || 2);
    while (size > 10 && (lines.length * size * 1.15 > h * .86 || lines.some((l) => x.measureText(l).width > w * .9))) { size *= .9; x.font = `800 ${size}px ${FONT}`; lines = wrap(x, o.text, w * .86, o.lines || 2); }
    x.fillStyle = o.fg || INK; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15));
  };
}
function seeded(n) { let s = (Math.abs(n * 9301 + 49297) % 233280) || 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

/* ---------------------------------------------------------------- the batch */
const M = new THREE.Matrix4(), L = new THREE.Matrix4(), NM = new THREE.Matrix3(), V = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3(), P0 = new THREE.Vector3();
export class Batch {
  constructor(atlas) { this.atlas = atlas; this.op = { p: [], n: [], c: [] }; this.tr = { p: [], n: [], c: [] }; this.at = { p: [], n: [], u: [] }; this.ink = { p: [], c: [] }; this.m = new THREE.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.stack.push(this.m.clone()); E.set(rx, ry, rz); L.compose(P0.set(x, y, z), Q.setFromEuler(E), SC.set(1, 1, 1)); this.m.multiply(L); return this; }
  pop() { this.m = this.stack.pop() || new THREE.Matrix4(); return this; }
  put(g, x, y, z, sx, sy, sz, c, o = {}) {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); L.compose(P0.set(x, y, z), Q.setFromEuler(E), SC.set(sx, sy, sz)); M.multiplyMatrices(this.m, L); NM.getNormalMatrix(M);
    const to = o.tr ? this.tr : this.op, col = color(c), p = g.p, n = g.n;
    for (let i = 0; i < p.length; i += 3) { V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); to.p.push(V.x, V.y, V.z); N.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(NM).normalize(); to.n.push(N.x, N.y, N.z); to.c.push(col.r, col.g, col.b); }
    if (g.e && o.ink !== false) this.edges(g.e, M, o.inkColor);
    return this;
  }
  edges(e, m, c) { const col = c ? color(c) : ink; for (let i = 0; i < e.length; i += 3) { V.set(e[i], e[i + 1], e[i + 2]).applyMatrix4(m); this.ink.p.push(V.x, V.y, V.z); this.ink.c.push(col.r, col.g, col.b); } }
  /* ink (or tinted) lines in the current frame: pts = [x0,y0,z0, x1,y1,z1, …] in pairs */
  lines(pts, c) { const col = c ? color(c) : ink; for (let i = 0; i < pts.length; i += 3) { V.set(pts[i], pts[i + 1], pts[i + 2]).applyMatrix4(this.m); this.ink.p.push(V.x, V.y, V.z); this.ink.c.push(col.r, col.g, col.b); } return this; }
  box(w, h, d, c, x, y, z, o) { return this.put(S.box(), x, y, z, w, h, d, c, o); }
  /* a cylinder standing on (x, y, z) when o.base, else centred there */
  cyl(rt, rb, h, c, x, y, z, o = {}) { const r = Math.max(rt, rb) || .001; return this.put(S.cyl(rt / r, rb / r, o.seg || 16), x, y + (o.base ? h / 2 : 0), z, r, h, r * (o.sz || 1), c, o); }
  ball(r, c, x, y, z, o = {}) { return this.put(S.ball(o.seg || 14, o.th || Math.PI), x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), c, Object.assign({ ink: false }, o)); }
  prism(w, h, d, c, x, y, z, o) { return this.put(S.prism(), x, y, z, w, h, d, c, o); }
  pyramid(w, h, d, c, x, y, z, o) { return this.put(S.pyramid(), x, y, z, w, h, d, c, o); }
  /* an atlas piece on a w×h quad facing +z (o.ry turns it); reg from Atlas.region */
  quad(w, h, reg, x, y, z, o = {}) {
    E.set(o.rx || 0, o.ry || 0, 0); L.compose(P0.set(x, y, z), Q.setFromEuler(E), SC.set(w, h, 1)); M.multiplyMatrices(this.m, L); NM.getNormalMatrix(M);
    const g = S.plane(), p = g.p, uv = g.uv;
    for (let i = 0, k = 0; i < p.length; i += 3, k += 2) { V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); this.at.p.push(V.x, V.y, V.z); N.set(0, 0, 1).applyMatrix3(NM).normalize(); this.at.n.push(N.x, N.y, N.z); this.at.u.push(reg.u0 + (reg.u1 - reg.u0) * uv[k], reg.v0 + (reg.v1 - reg.v0) * uv[k + 1]); }
    if (o.ink) { const hw = .5, hh = .5; const q = [-hw, -hh, 0, hw, -hh, 0, hw, -hh, 0, hw, hh, 0, hw, hh, 0, -hw, hh, 0, -hw, hh, 0, -hw, -hh, 0]; const e = new Float32Array(q); this.edges(e, M); }
    return this;
  }
  /* a sign: text on a board, painted once into the atlas */
  sign(text, w, h, x, y, z, o = {}) { const pw = Math.round(Math.min(1000, 160 * w)), ph = Math.round(Math.min(500, 160 * h)), reg = this.atlas.region('sign:' + text + pw + 'x' + ph + (o.bg || '') + (o.fg || ''), pw, ph, lettering({ text, bg: o.bg, fg: o.fg, lines: o.lines, border: o.border })); return this.quad(w, h, reg, x, y, z, o); }
  empty() { return !this.op.p.length && !this.ink.p.length && !this.tr.p.length && !this.at.p.length; }
  tris() { return (this.op.p.length + this.tr.p.length + this.at.p.length) / 9; }
}
/* the meshes of a batch: { solid, ink, glass, atlas } (each may be null); mats from materials() */
export function meshes(b, mats, opts = {}) {
  const geo = (o, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); if (o.c) g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.computeBoundingSphere(); return g; };
  const out = { solid: null, ink: null, glass: null, atlas: null };
  if (b.op.p.length) { out.solid = new THREE.Mesh(geo(b.op), opts.solid || mats.solid); out.solid.castShadow = opts.cast !== false; out.solid.receiveShadow = true; }
  if (b.tr.p.length) { out.glass = new THREE.Mesh(geo(b.tr), opts.glass || mats.glass); out.glass.renderOrder = 2; }
  if (b.at.p.length) { out.atlas = new THREE.Mesh(geo(b.at, true), opts.atlas || mats.atlas); out.atlas.renderOrder = 1; }
  if (b.ink.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.ink.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.ink.c, 3)); g.computeBoundingSphere(); out.ink = new THREE.LineSegments(g, opts.ink || mats.ink); }
  return out;
}
export function materials(atlas) {
  return {
    solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .38, depthWrite: false }),
    atlas: new THREE.MeshBasicMaterial({ map: atlas.tex, transparent: true, alphaTest: .03, side: THREE.DoubleSide }),
    ink: new THREE.LineBasicMaterial({ vertexColors: true })
  };
}

/* ---------------------------------------------------------------- painted pieces */
const PANE = {
  sash: (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dcecf6'); g.addColorStop(1, '#a9cde3'); x.fillStyle = g; x.fillRect(0, 0, w, h); bars(x, w, h, 2, 3); },
  tall: (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e2f0f8'); g.addColorStop(1, '#a3c8df'); x.fillStyle = g; x.fillRect(0, 0, w, h); bars(x, w, h, 3, 6); },
  arched: (x, w, h) => { arch(x, w, h, w / 2); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e3f0f7'); g.addColorStop(1, '#a8cbe0'); x.fillStyle = g; x.fill(); x.save(); x.clip(); bars(x, w, h, 2, 4); x.restore(); arch(x, w, h, w / 2); frame(x); },
  round: (x, w, h) => { x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, 0, 0, Math.PI * 2); x.fillStyle = '#cfe3ef'; x.fill(); x.save(); x.clip(); x.strokeStyle = INK; x.lineWidth = 5; for (let a = 0; a < 8; a++) { x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + Math.cos(a * Math.PI / 4) * w, h / 2 + Math.sin(a * Math.PI / 4) * h); x.stroke(); } x.restore(); x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, 0, 0, Math.PI * 2); frame(x); },
  lancet: (x, w, h) => {   // a tall pointed window of coloured glass in lead
    const r = seeded(w * 7 + h), pal = ['#d8584a', '#e8b84a', '#4f7fc0', '#6aa06a', '#9a6ac0', '#f1e3b8', '#3f8f9a'];
    lancetPath(x, w, h); x.save(); x.clip();
    for (let yy = 0; yy < h; yy += 26) for (let xx = 0; xx < w; xx += 22) { x.fillStyle = pal[(r() * pal.length) | 0]; x.globalAlpha = .55 + r() * .4; x.fillRect(xx, yy, 22, 26); }
    x.globalAlpha = 1; x.strokeStyle = '#2d2622'; x.lineWidth = 3; for (let yy = 0; yy < h; yy += 26) { x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); } for (let xx = 0; xx < w; xx += 22) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); }
    x.restore(); lancetPath(x, w, h); frame(x, 8);
  }
};
function bars(x, w, h, cols, rows) { x.strokeStyle = '#fdfaf3'; x.lineWidth = Math.max(4, w * .03); for (let i = 1; i < cols; i++) { x.beginPath(); x.moveTo(w * i / cols, 0); x.lineTo(w * i / cols, h); x.stroke(); } for (let j = 1; j < rows; j++) { x.beginPath(); x.moveTo(0, h * j / rows); x.lineTo(w, h * j / rows); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); }
function arch(x, w, h, r) { x.beginPath(); x.moveTo(4, h - 4); x.lineTo(4, r); x.arc(w / 2, r, w / 2 - 4, Math.PI, 0); x.lineTo(w - 4, h - 4); x.closePath(); }
function lancetPath(x, w, h) { const s = w * .95; x.beginPath(); x.moveTo(4, h - 4); x.lineTo(4, s); x.arc(w - 4, s, w - 8, Math.PI, Math.PI * 1.333, false); x.arc(4, s, w - 8, Math.PI * 1.667, 0, false); x.lineTo(w - 4, h - 4); x.closePath(); }
function frame(x, lw = 6) { x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); }
const PAINT = {
  mural: (seed) => (x, w, h) => {   // a large painted panel: sky, ground and a few robed figures, no particular picture
    const r = seeded(seed), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9d7a8'); g.addColorStop(.6, '#c9a86a'); g.addColorStop(1, '#8c6a3f'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { const cx = w * (.12 + .76 * r()), cy = h * (.45 + .3 * r()), s = h * (.18 + .12 * r()); x.fillStyle = ['#7b4a3a', '#e9e0cc', '#4c5b78', '#a6463b', '#d9b45a'][i % 5]; x.beginPath(); x.ellipse(cx, cy, s * .32, s, (r() - .5) * .5, 0, Math.PI * 2); x.fill(); x.fillStyle = '#e8c9a6'; x.beginPath(); x.arc(cx, cy - s * 1.05, s * .2, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = '#b8902f'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16); x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4);
  },
  portrait: (seed) => (x, w, h) => { const r = seeded(seed); x.fillStyle = ['#5b4a3a', '#3f4d5c', '#4f5b3f'][(r() * 3) | 0]; x.fillRect(0, 0, w, h); x.fillStyle = '#2d2622'; x.beginPath(); x.ellipse(w / 2, h * .95, w * .38, h * .4, 0, Math.PI, 0); x.fill(); x.fillStyle = '#e2c3a0'; x.beginPath(); x.ellipse(w / 2, h * .42, w * .17, h * .16, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#b8902f'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); },
  tablet: (seed) => (x, w, h) => { const r = seeded(seed); x.fillStyle = '#f1ede4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#9c968a'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#8f887c'; x.fillRect(w * .25, h * .07, w * .5, h * .045); for (let y = h * .17; y < h * .92; y += h * .045) { const l = w * (.3 + .55 * r()); x.fillRect((w - l) / 2, y, l, h * .014); } },
  board: (text) => (x, w, h) => { x.fillStyle = '#36584a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.75)'; x.fillStyle = 'rgba(255,255,255,.82)'; x.font = `700 ${h * .2}px ${FONT}`; x.textAlign = 'left'; x.fillText(text || 'A b c  1 2 3', w * .06, h * .3); x.lineWidth = 3; x.beginPath(); x.moveTo(w * .06, h * .5); x.bezierCurveTo(w * .3, h * .38, w * .4, h * .7, w * .62, h * .52); x.stroke(); x.font = `600 ${h * .14}px ${FONT}`; x.fillText('2 + 3 = 5', w * .62, h * .8); },
  white: (text) => (x, w, h) => { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d6fb5'; x.font = `700 ${h * .18}px ${FONT}`; x.fillText(text || '', w * .06, h * .3); x.strokeStyle = '#c0503c'; x.lineWidth = 3; x.strokeRect(w * .58, h * .45, w * .3, h * .3); },
  map: () => (x, w, h) => { x.fillStyle = '#a9cfe6'; x.fillRect(0, 0, w, h); x.fillStyle = '#b9d79a'; for (const [a, b, c, d] of [[.12, .3, .16, .2], [.2, .65, .07, .16], [.47, .32, .08, .14], [.5, .62, .08, .18], [.7, .35, .17, .17], [.82, .72, .07, .07]]) { x.beginPath(); x.ellipse(w * a, h * b, w * c, h * d, .3, 0, Math.PI * 2); x.fill(); } x.strokeStyle = INK; x.lineWidth = 5; x.strokeRect(2, 2, w - 4, h - 4); },
  flag: () => (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#fdfaf3' : '#c0403a'; x.fillRect(0, h * i / 13, w, h / 13 + 1); } x.fillStyle = '#3c4d86'; x.fillRect(0, 0, w * .4, h * 7 / 13); x.fillStyle = '#fdfaf3'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w * .4 * (i + .5) / 6, h * 7 / 13 * (j + .5) / 5, 3, 0, 7); x.fill(); } },
  bulletin: (seed) => (x, w, h) => { const r = seeded(seed); x.fillStyle = '#d6a873'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = ['#fdfaf3', '#fbeec2', '#d8ecd9', '#f8dbe0', '#d9e6f6'][i % 5]; const pw = w * (.14 + .08 * r()), ph = h * (.2 + .12 * r()), px = w * .05 + r() * (w * .9 - pw), py = h * .07 + r() * (h * .86 - ph); x.fillRect(px, py, pw, ph); x.fillStyle = '#c0503c'; x.beginPath(); x.arc(px + pw / 2, py + 6, 4, 0, 7); x.fill(); } x.strokeStyle = '#8a5d3e'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); },
  alphabet: () => (x, w, h) => { const s = 'AaBbCcDdEeFfGgHhIiJjKkLlMm'; const n = s.length / 2, cw = w / n; for (let i = 0; i < n; i++) { x.fillStyle = ['#fbeec2', '#d8ecd9', '#f8dbe0', '#d9e6f6'][i % 4]; x.fillRect(i * cw + 2, 2, cw - 4, h - 4); x.fillStyle = INK; x.font = `800 ${h * .55}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s[i * 2] + s[i * 2 + 1], i * cw + cw / 2, h / 2); } },
  clock: () => (x, w, h) => { x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 4, 0, 7); x.fillStyle = PAPER; x.fill(); x.strokeStyle = INK; x.lineWidth = 7; x.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * w * .36, h / 2 + Math.sin(a) * h * .36); x.lineTo(w / 2 + Math.cos(a) * w * .42, h / 2 + Math.sin(a) * h * .42); x.lineWidth = 4; x.stroke(); } x.lineWidth = 6; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2, h * .2); x.moveTo(w / 2, h / 2); x.lineTo(w * .7, h * .55); x.stroke(); }
};
function paint(b, key, pw, ph, fn) { return b.atlas.region(key, pw, ph, fn); }

/* ---------------------------------------------------------------- little helpers that several pieces share */
function chair(b, x, z, ry, c = WOOD, s = 1) {
  b.push(x, 0, z, ry); b.box(.4 * s, .04, .38 * s, c, 0, .44 * s, 0); b.box(.4 * s, .34 * s, .04, c, 0, .63 * s, -.18 * s);
  for (const [lx, lz] of [[-.17, -.16], [.17, -.16], [-.17, .16], [.17, .16]]) b.box(.03, .44 * s, .03, IRON, lx * s, .22 * s, lz * s, { ink: false });
  b.pop();
}
function legs(b, w, d, h, c = DARK, t = .06) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(t, h, t, c, sx * (w / 2 - t), h / 2, sz * (d / 2 - t)); }
function books(b, w, y, z, seed, depth = .26) {
  const r = seeded(seed), pal = ['#c0503c', '#3d6fb5', '#5f8f6a', '#d59a3c', '#7b4a52', '#4a5f7d', '#a0866a', '#2d4d3a'];
  for (let x = -w / 2 + .04; x < w / 2 - .06;) { const bw = .04 + r() * .05, bh = .2 + r() * .1; b.box(bw, bh, depth, pal[(r() * pal.length) | 0], x + bw / 2, y + bh / 2, z, { ink: false }); x += bw + .005; }
}
function shelfUnit(b, w, h, d, seed, c = WOOD) {
  b.box(w, h, .03, DARK, 0, h / 2, -d / 2 + .015); b.box(.04, h, d, c, -w / 2 + .02, h / 2, 0); b.box(.04, h, d, c, w / 2 - .02, h / 2, 0);
  const n = Math.max(2, Math.round(h / .38)); for (let i = 0; i <= n; i++) { const y = .05 + (h - .1) * i / n; b.box(w, .03, d, c, 0, y, 0, { ink: i === 0 || i === n }); if (i < n) books(b, w - .08, y + .015, 0, seed + i, d * .8); }
}
function lamp(b, x, y, z) { b.cyl(.012, .012, .3, BRASS, x, y, z, { base: true, seg: 6, ink: false }); b.cyl(.06, .13, .1, LAMP, x, y + .3, z, { seg: 12 }); }
function figure(b, c, seated) {   // a statue's figure, roughly human, in one colour
  if (seated) { b.box(.9, .5, .8, c, 0, .25, -.05); b.box(.7, .9, .5, c, 0, .95, -.15); b.box(.5, .12, .7, c, 0, .55, .25); b.ball(.19, c, 0, 1.6, -.1); b.box(.2, .5, .22, c, -.18, .3, .45); b.box(.2, .5, .22, c, .18, .3, .45); }
  else { b.cyl(.3, .45, 1.5, c, 0, 0, 0, { base: true, seg: 10 }); b.cyl(.22, .3, .5, c, 0, 1.5, 0, { base: true, seg: 10 }); b.ball(.18, c, 0, 2.18, 0); }
}
function railing(b, w, h, c = IRON) { b.box(w, .05, .06, c, 0, h, 0); for (let x = -w / 2; x <= w / 2 + 1e-6; x += Math.max(.12, w / Math.max(1, Math.round(w / .14)))) b.box(.025, h, .025, c, x, h / 2, 0, { ink: false }); b.lines([-w / 2, 0, 0, -w / 2, h, 0, w / 2, 0, 0, w / 2, h, 0]); }

/* ---------------------------------------------------------------- buildings: seven styles */
export const STYLES = {
  georgian: { wall: '#b5553f', trim: '#f4efe4', roof: '#5d6470', base: '#8f8a80', roofKind: 'gable' },
  granite: { wall: '#d8d4c8', trim: '#ece9df', roof: '#6b7078', base: '#b8b2a5', roofKind: 'hip' },
  gothic: { wall: '#d6b78a', trim: '#efe2c4', roof: '#8a7c6a', base: '#a89878', roofKind: 'flat' },
  victorian: { wall: '#a8513c', trim: '#e9dcc0', roof: '#4f5866', base: '#6f6a62', roofKind: 'steep', band: '#3a3330' },
  classical: { wall: '#e3dccb', trim: '#f3eee2', roof: '#9a9488', base: '#c9c1ae', roofKind: 'flat' },
  modern: { wall: '#efe6d6', trim: '#d9cdb8', roof: '#8d8577', base: '#b9b0a0', roofKind: 'flat' },
  station: { wall: '#f1ead9', trim: '#6f8f5a', roof: '#7a4b3a', base: '#a49a8a', roofKind: 'gable' }
};
function windowsOn(b, len, h, z, st, opts) {   // rows of windows on a face at local z (facing +z)
  const floors = Math.max(1, Math.round(h / 3.4)), cols = Math.max(1, Math.floor((len - 1.2) / 2.4)), skipMid = opts && opts.door;
  for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
    const x = -len / 2 + (len) * (i + .5) / cols, y = 1.7 + f * (h - .6) / floors; if (skipMid && f === 0 && Math.abs(x) < 1.4) continue;
    const ww = opts && opts.narrow ? .7 : 1, wh = opts && opts.tall ? 2.1 : 1.5;
    b.box(ww + .2, wh + .2, .06, st.trim, x, y, z + .01, { ink: false }); b.box(ww, wh, .06, '#93aebe', x, y, z + .04);
    b.lines([x, y - wh / 2, z + .075, x, y + wh / 2, z + .075, x - ww / 2, y + wh * .1, z + .075, x + ww / 2, y + wh * .1, z + .075], '#e9eef0');
  }
}
function building(b, it, c) {
  const st = STYLES[it.style] || STYLES.georgian, w = it.w, d = it.d, h = it.h;
  let front = d / 2, body = d, bz = 0;
  if (it.style === 'classical') { body = d - 2.4; bz = -1.2; front = d / 2 - 2.4; }
  b.box(w + .2, .5, body + .2, st.base, 0, .25, bz); b.box(w, h, body, st.wall, 0, h / 2, bz);
  b.box(w + .3, .28, body + .3, st.trim, 0, h - .1, bz);
  if (st.band) for (let y = 1.2; y < h - 1; y += 2.2) b.box(w + .04, .18, body + .04, st.band, 0, y, bz, { ink: false });
  // roof
  const rk = it.roof || st.roofKind;
  if (rk === 'gable') b.prism(w + .5, Math.min(d, w) * .32, body + .5, st.roof, 0, h, bz);
  else if (rk === 'steep') b.prism(w + .5, Math.min(d, w) * .7, body + .5, st.roof, 0, h, bz);
  else if (rk === 'hip') b.pyramid(w + .4, Math.min(w, body) * .22, body + .4, st.roof, 0, h, bz);
  else { b.box(w + .1, .7, .2, st.trim, 0, h + .35, bz + body / 2); b.box(w + .1, .7, .2, st.trim, 0, h + .35, bz - body / 2); b.box(.2, .7, body, st.trim, -w / 2, h + .35, bz); b.box(.2, .7, body, st.trim, w / 2, h + .35, bz); b.box(w - .1, .05, body - .1, st.roof, 0, h + .03, bz, { ink: false }); }
  if (it.chimneys) for (const sx of [-1, 1]) b.box(.8, 2, 1.2, st.wall, sx * (w / 2 - .7), h + 1.3, bz);
  if (it.cupola) { b.box(1.4, 1.2, 1.4, st.trim, 0, h + Math.min(d, w) * .32 + .2, bz); b.pyramid(1.7, 1.2, 1.7, st.roof, 0, h + Math.min(d, w) * .32 + .8, bz); }
  if (it.tower) { const tx = (it.tower === 'W' ? -1 : 1) * (w / 2 - 2.5), th = h * 1.9; b.box(4.4, th, 4.4, st.wall, tx, th / 2, bz + body / 2 - 2.2); b.box(4.7, .3, 4.7, st.trim, tx, th, bz + body / 2 - 2.2); b.pyramid(4.6, th * .55, 4.6, st.roof, tx, th, bz + body / 2 - 2.2); }
  if (it.style === 'gothic') {   // a taller middle with piers and four arched openings
    const cw = it.centerW || w * .3, ch = h * 1.3; b.box(cw, ch, body + .6, st.wall, 0, ch / 2, bz + .3); b.box(cw + .3, .3, body + .9, st.trim, 0, ch, bz + .3);
    for (let i = 0; i <= 4; i++) b.box(.5, ch + .9, .5, st.trim, -cw / 2 + cw * i / 4, (ch + .9) / 2, front + .55);
    for (let i = 0; i < 4; i++) { const x = -cw / 2 + cw * (i + .5) / 4; b.box(cw / 4 - .9, 2.6, .1, '#4a3a30', x, 1.8, front + .62); b.ball((cw / 4 - .9) / 2, '#4a3a30', x, 3.1, front + .62, { th: Math.PI / 2, sz: .1 }); }
    windowsOn(b, cw, ch, front + .61, st, { narrow: true, tall: true, door: true });
  }
  if (it.style === 'classical') {   // a portico of columns and broad steps
    const n = it.columns || 8, cz = d / 2 - 1.8; b.box(w * .8, .6, .7, st.trim, 0, h - .2, cz);
    for (let i = 0; i < n; i++) b.cyl(.33, .38, h - 1.4, st.trim, -w * .38 + w * .76 * i / (n - 1), .9, cz, { base: true, seg: 14 });
    for (let s = 0; s < 3; s++) { const dd = 2.4 - s * .6; b.box(w * .85, .3, dd, st.base, 0, .15 + s * .3, d / 2 - 2.4 + dd / 2); }
  }
  if (it.style === 'modern') { b.box(w + 1.2, .25, body + 1.2, st.trim, 0, h + .12, bz); b.box(w * .7, h * .6, .08, '#a7c4d2', 0, h * .4, front + .04); }
  if (it.style === 'station' && it.canopy) { const cd = it.canopy; b.box(w * .9, .25, cd, st.trim, 0, 3.6, front + cd / 2); for (const sx of [-1, 1]) b.box(.2, 3.5, .2, PAPER, sx * w * .4, 1.75, front + cd - .2); }
  // windows and the door
  const door = it.door !== false;
  if (it.style !== 'modern') { windowsOn(b, w * (it.style === 'gothic' ? .9 : 1), h, front, st, { door }); b.push(0, 0, 0, Math.PI); windowsOn(b, w, h, body / 2 - bz, st, {}); b.pop(); }
  for (const s of [-1, 1]) { b.push(0, 0, bz, s * Math.PI / 2); windowsOn(b, body, h, w / 2, st, {}); b.pop(); }
  if (door && it.style !== 'gothic') { b.box(1.8, 2.8, .1, st.trim, 0, 1.4, front + .05); b.box(1.4, 2.5, .12, '#5a4030', 0, 1.25, front + .07); }
  if (it.label) b.sign(c.text(it.label), Math.min(w * .5, 4), .55, 0, it.style === 'gothic' ? h * 1.3 - 1 : 3.3, front + (it.style === 'gothic' ? .9 : .14), { bg: st.trim });
}

/* ---------------------------------------------------------------- the kit: one drawing per name (KIT:BEGIN … KIT:END)
   Each draws in the item's own frame: floor pieces stand on y = 0 centred on 0,0 with their front toward +z; wall pieces
   hang on the wall surface (z = 0, the room toward +z, it.y = the centre's height); ceiling pieces hang down from y = 0.
   it carries the resolved size (it.w, it.d, it.h); c = { lang, text(o), theme, space, seed }. */
export const KIT = {
  /* KIT:BEGIN */
  'desk': (b, it) => { const w = it.w, h = it.h; b.box(w - .05, .04, .46, it.color || WOOD, 0, h, .22); b.box(w - .15, .12, .38, DARK, 0, h - .09, .22); for (const sx of [-1, 1]) { b.box(.03, h, .03, IRON, sx * (w / 2 - .08), h / 2, .04, { ink: false }); b.box(.03, h, .03, IRON, sx * (w / 2 - .08), h / 2, .4, { ink: false }); } chair(b, 0, -.24, 0, it.chair || '#d98a6c', .95); },
  'teacher-desk': (b, it) => { const { w, d, h } = it; b.box(w, .05, d, it.color || DARK, 0, h, 0); b.box(.4, h - .05, d - .06, it.color || WOOD, -w / 2 + .23, (h - .05) / 2, 0); b.box(.4, h - .05, d - .06, it.color || WOOD, w / 2 - .23, (h - .05) / 2, 0); b.box(w - .9, .5, .03, it.color || WOOD, 0, h - .3, d / 2 - .05); books(b, .3, h + .025, -.1, 3, .2); b.ball(.07, '#c0503c', .35, h + .1, 0); chair(b, 0, -d / 2 + .05, 0, '#7a5540'); },
  'chair': (b, it) => chair(b, 0, 0, 0, it.color || WOOD),
  'table': (b, it) => { b.box(it.w, .05, it.d, it.color || WOOD, 0, it.h, 0); legs(b, it.w, it.d, it.h - .03, DARK); },
  'round-table': (b, it) => { b.cyl(it.w / 2, it.w / 2, .05, it.color || WOOD, 0, it.h, 0, { seg: 24 }); b.cyl(.06, .08, it.h, DARK, 0, 0, 0, { base: true, seg: 8 }); b.cyl(.3, .3, .04, DARK, 0, 0, 0, { base: true, seg: 12 }); },
  'lunch-table': (b, it) => { const { w, h } = it; b.box(w, .05, .76, it.color || '#e8dcc6', 0, h, 0); legs(b, w * .9, .6, h - .03, METAL, .05); for (const s of [-1, 1]) { b.box(w, .05, .3, it.bench || '#6f8fb3', 0, .45, s * .6); b.box(.05, .43, .05, METAL, -w * .4, .21, s * .6, { ink: false }); b.box(.05, .43, .05, METAL, w * .4, .21, s * .6, { ink: false }); } },
  'refectory-table': (b, it) => { const { w, h } = it; b.box(w, .07, .95, it.color || '#7a5038', 0, h, 0); legs(b, w * .95, .8, h - .03, '#5b3d26', .08); const n = Math.max(2, Math.round(w / .7)); for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; chair(b, x, -.68, 0, '#6b4630', .95); chair(b, x, .68, Math.PI, '#6b4630', .95); } },
  'reading-table': (b, it) => { const { w, h } = it; b.box(w, .06, 1.1, it.color || '#8a5a34', 0, h, 0); legs(b, w * .96, .95, h - .03, '#5b3d26', .08); const n = Math.max(1, Math.round(w / 1.1)); for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; lamp(b, x, h + .03, 0); chair(b, x, -.78, 0, '#6b4630'); chair(b, x, .78, Math.PI, '#6b4630'); } },
  'bench': (b, it) => { b.box(it.w, .06, it.d, it.color || WOOD, 0, it.h, 0); for (const sx of [-1, 1]) b.box(.06, it.h, it.d * .8, DARK, sx * (it.w / 2 - .1), it.h / 2, 0); },
  'bookshelf': (b, it, c) => shelfUnit(b, it.w, it.h, it.d, (it.x * 13 + it.z * 7) | 0, it.color || WOOD),
  'bookstack': (b, it) => { const { w, h, d } = it, seed = (it.x * 11 + it.z * 5) | 0; b.box(w, .06, d, DARK, 0, h, 0); for (const s of [-1, 1]) { b.push(0, 0, s * d / 4, s < 0 ? Math.PI : 0); shelfUnit(b, w, h, d / 2, seed + s * 50, it.color || '#a87a52'); b.pop(); } },
  'card-catalog': (b, it) => { const { w, h, d } = it; b.box(w, h, d, it.color || '#9a6b4a', 0, h / 2, 0); const pts = []; for (let i = 1; i < 6; i++) pts.push(-w / 2 + w * i / 6, .1, d / 2 + .005, -w / 2 + w * i / 6, h - .05, d / 2 + .005); for (let j = 1; j < 8; j++) pts.push(-w / 2, .1 + (h - .15) * j / 8, d / 2 + .005, w / 2, .1 + (h - .15) * j / 8, d / 2 + .005); b.lines(pts); },
  'globe': (b, it) => { b.cyl(.2, .25, .05, DARK, 0, 0, 0, { base: true }); b.cyl(.03, .03, .55, DARK, 0, .05, 0, { base: true, seg: 6 }); b.ball(.25, '#7fb2d8', 0, .82, 0, { seg: 16 }); b.ball(.12, '#9bc77d', .14, .9, .14, { sx: 1, sy: .8, sz: .5 }); },
  'piano': (b, it) => { const { w, d, h } = it; b.box(w, h, d * .55, it.color || '#2f2725', 0, h / 2, -d * .2); b.box(w, .08, d * .45, '#2f2725', 0, .72, d * .25); b.box(w - .1, .03, .16, PAPER, 0, .77, d * .27, { ink: false }); for (let x = -w / 2 + .12; x < w / 2 - .1; x += .05) b.box(.02, .02, .09, '#1e1a18', x, .795, d * .23, { ink: false }); for (const sx of [-1, 1]) b.box(.08, .72, .08, '#2f2725', sx * (w / 2 - .06), .36, d * .4); },
  'lectern': (b, it) => { b.box(.5, .06, .4, DARK, 0, .02, 0); b.box(.12, it.h - .1, .12, it.color || WOOD, 0, (it.h - .1) / 2, 0); b.box(.6, .06, .45, it.color || WOOD, 0, it.h, .02, { rx: -.35 }); },
  'lockers': (b, it) => { const { w, h, d } = it, n = Math.max(1, Math.round(w / .38)), c = it.color || '#6f8fb3'; b.box(w, h, d, c, 0, h / 2, 0); const pts = []; for (let i = 1; i < n; i++) pts.push(-w / 2 + w * i / n, .05, d / 2 + .005, -w / 2 + w * i / n, h, d / 2 + .005); for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; for (let k = 0; k < 3; k++) pts.push(x - .08, h - .25 - k * .05, d / 2 + .006, x + .08, h - .25 - k * .05, d / 2 + .006); b.box(.03, .1, .02, METAL, x + .12, h * .5, d / 2 + .01, { ink: false }); } b.lines(pts); b.box(w, .08, d + .02, '#3d3a38', 0, .04, 0, { ink: false }); },
  'trophy-case': (b, it) => { const { w, h, d } = it; b.box(w, .8, d, it.color || '#8a5d3e', 0, .4, 0); b.box(w, .08, d, it.color || '#8a5d3e', 0, h - .04, 0); b.box(w - .06, h - .88, d - .06, GLASS, 0, .8 + (h - .88) / 2, 0, { tr: true }); for (let i = 0; i < 4; i++) { const x = -w / 2 + w * (i + .5) / 4; b.cyl(.04, .06, .06, BRASS, x, .8, 0, { base: true, seg: 8, ink: false }); b.cyl(.09, .03, .16, BRASS, x, .86, 0, { base: true, seg: 10 }); } b.box(w - .1, .02, d - .1, '#a0866a', 0, 1.35, 0, { ink: false }); },
  'display-case': (b, it) => { const { w, h, d } = it; b.box(w, h * .7, d, it.color || '#8a5d3e', 0, h * .35, 0); b.box(w - .04, h * .3, d - .04, GLASS, 0, h * .85, 0, { tr: true }); b.box(w * .5, .03, d * .4, PAPER, 0, h * .71, 0, { ink: false }); },
  'drinking-fountain': (b, it) => { b.box(it.w, .25, it.d, METAL, 0, it.h - .12, 0); b.box(.2, it.h - .25, .2, METAL, 0, (it.h - .25) / 2, -.05); },
  'plant': (b, it) => { b.cyl(.2, .15, .35, it.pot || '#c96f5c', 0, 0, 0, { base: true, seg: 12 }); b.ball(.32, '#6fa58a', 0, .7, 0, { sy: 1.2 }); b.ball(.22, '#8cc09a', .12, .95, .05); },
  'armchair': (b, it) => { const c = it.color || '#7b4a52'; b.box(.8, .4, .8, c, 0, .2, 0); b.box(.8, .5, .15, c, 0, .65, -.33); b.box(.13, .25, .8, c, -.34, .52, 0); b.box(.13, .25, .8, c, .34, .52, 0); },
  'sofa': (b, it) => { const c = it.color || '#7b4a52', w = it.w; b.box(w, .4, .8, c, 0, .2, 0); b.box(w, .45, .18, c, 0, .62, -.31); b.box(.16, .25, .8, c, -w / 2 + .08, .52, 0); b.box(.16, .25, .8, c, w / 2 - .08, .52, 0); },
  'cubbies': (b, it) => { const { w, h, d } = it, nx = Math.max(1, Math.round(w / .4)), ny = 3; b.box(w, h, d, it.color || '#e8c98f', 0, h / 2, 0); const pal = ['#e56b58', '#6d8ccf', '#f2b134', '#7cbf9b', '#9a72c4']; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -w / 2 + w * (i + .5) / nx, y = h * (j + .5) / ny; b.box(w / nx - .06, h / ny - .06, .02, '#d9b98a', x, y, d / 2 - .1, { ink: false }); if ((i + j) % 2 === 0) b.box(.22, .2, .15, pal[(i + j * 2) % pal.length], x, y - .03, d / 2 - .05); } const pts = []; for (let i = 0; i <= nx; i++) pts.push(-w / 2 + w * i / nx, 0, d / 2 + .003, -w / 2 + w * i / nx, h, d / 2 + .003); for (let j = 1; j < ny; j++) pts.push(-w / 2, h * j / ny, d / 2 + .003, w / 2, h * j / ny, d / 2 + .003); b.lines(pts); },
  'easel': (b, it, c) => { for (const x of [-.26, .26]) b.box(.04, 1.6, .04, DARK, x, .8, .05, { rz: -x * .25 }); b.box(.04, 1.6, .04, DARK, 0, .78, -.22, { rx: .3 }); b.box(.7, .05, .12, WOOD, 0, .7, .1); b.box(.66, .82, .03, PAPER, 0, 1.14, .1, { rx: -.1 }); if (it.text) b.sign(c.text(it.text), .6, .74, 0, 1.14, .125, { rx: -.1, border: false }); },
  'counter': (b, it) => { const { w, d, h } = it; b.box(w, h - .05, d, it.color || '#a87a52', 0, (h - .05) / 2, 0); b.box(w + .08, .05, d + .08, it.top || '#e8dcc6', 0, h - .025, 0); },
  'column': (b, it, c) => { const h = it.h || c.space.height || 3.3, r = it.w / 2; b.box(r * 2.4, .3, r * 2.4, it.trim || '#e8e1d2', 0, .15, 0); b.cyl(r * .9, r, h - .6, it.color || '#ece6da', 0, .3, 0, { base: true, seg: 16 }); b.box(r * 2.4, .3, r * 2.4, it.trim || '#e8e1d2', 0, h - .15, 0); },
  'seats': (b, it) => { const w = it.w, n = Math.max(1, Math.round(w / .55)), c = it.color || '#a44a4a'; for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; b.box(.48, .1, .42, c, x, .45, .05); b.box(.48, .5, .08, c, x, .7, -.2); b.box(.05, .6, .45, IRON, x - .26, .3, 0, { ink: false }); } b.box(.05, .6, .45, IRON, w / 2 - .02, .3, 0, { ink: false }); },
  'railing': (b, it) => railing(b, it.w, it.h, it.color || IRON),
  'rug': (b, it) => { b.box(it.w, .02, it.d, it.color || '#c96f5c', 0, .01, 0, { ink: false }); b.box(it.w - .3, .021, it.d - .3, it.inner || '#e0a47a', 0, .011, 0); },
  'stage': (b, it) => { const { w, d, h } = it; b.box(w, h, d, it.color || '#b88a5a', 0, h / 2, 0); b.box(w + .04, .08, d + .04, '#8a5d3e', 0, h - .04, 0); const pts = []; for (let x = -w / 2 + .3; x < w / 2; x += .3) pts.push(x, h + .002, -d / 2, x, h + .002, d / 2); b.lines(pts, '#a0764c'); },
  'platform': (b, it) => { b.box(it.w, it.h, it.d, it.color || '#b88a5a', 0, it.h / 2, 0); },
  'steps': (b, it) => { const { w, d, h } = it, n = Math.max(1, Math.ceil(h / .18 - 1e-6)), t = d / n; for (let i = 0; i < n; i++) { const y = h * (i + 1) / n; b.box(w, y, t, it.color || '#d9cbb0', 0, y / 2, d / 2 - t * (i + .5)); } },
  'stairs': (b, it) => {   // a flight rising toward -z to it.h; it.blocked: a rope at its foot
    const { w, d, h } = it, n = Math.max(3, Math.round(h / .17)), t = d / n, c = it.color || '#d9cbb0';
    for (let i = 0; i < n; i++) { const y = h * (i + 1) / n; b.box(w, y, t, c, 0, y / 2, d / 2 - t * (i + .5), { ink: i % 2 === 0 || i === n - 1 }); }
    for (const sx of [-1, 1]) { b.push(sx * (w / 2 + .04), h / 2 + .55, 0, 0, Math.atan2(h, d)); b.box(.06, .06, Math.hypot(h, d), it.rail || DARK, 0, 0, 0); b.pop(); b.box(.08, 1.1, .08, it.rail || DARK, sx * (w / 2 + .04), .55, d / 2 - .05); }
    if (it.blocked) { for (const sx of [-1, 1]) { b.cyl(.04, .04, .95, BRASS, sx * (w / 2 - .25), 0, d / 2 + .25, { base: true, seg: 8 }); b.cyl(.12, .12, .04, BRASS, sx * (w / 2 - .25), 0, d / 2 + .25, { base: true, seg: 10, ink: false }); } b.box(w - .5, .05, .05, '#a44a4a', 0, .85, d / 2 + .25); }
  },
  'tiers': (b, it) => {   // rows of seats in a curve: r0 to r1 from the middle, between angles a0 and a1 (0 = toward +z), rising by it.rise a row
    const rows = it.rows || 6, r0 = P(it.r0, 4), r1 = P(it.r1, 9), a0 = P(it.a0, -90) * Math.PI / 180, a1 = P(it.a1, 90) * Math.PI / 180, rise = it.rise || .32, c = it.color || '#b88a5a';
    for (let i = 0; i < rows; i++) { const ra = r0 + (r1 - r0) * i / rows, rb = r0 + (r1 - r0) * (i + 1) / rows, rm = (ra + rb) / 2, y = rise * (i + 1), n = Math.max(3, Math.round((a1 - a0) * rm / .9));
      for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * (k + .5) / n, len = (a1 - a0) * rm / n + .02; b.push(Math.sin(a) * rm, 0, Math.cos(a) * rm, a); b.box(len, y, rb - ra, c, 0, y / 2, 0, { ink: k === 0 || k === n - 1 ? true : false }); b.box(len, .4, .06, it.back || '#7a5038', 0, y + .2, (rb - ra) / 2 - .05, { ink: false }); b.pop(); }
      const seg = []; for (let k = 0; k < n; k++) { const p = a0 + (a1 - a0) * k / n, q = a0 + (a1 - a0) * (k + 1) / n; seg.push(Math.sin(p) * ra, y, Math.cos(p) * ra, Math.sin(q) * ra, y, Math.cos(q) * ra); } b.lines(seg); }
  },
  'tree': (b, it) => { const h = it.h; b.cyl(.14, .22, h * .45, '#7a5a3a', 0, 0, 0, { base: true, seg: 8 }); const g = it.color || '#6fa58a'; b.ball(h * .22, g, 0, h * .62, 0, { seg: 12 }); b.ball(h * .17, '#86b88f', h * .12, h * .78, h * .06, { seg: 10 }); b.ball(h * .16, '#5f9478', -h * .13, h * .72, -h * .05, { seg: 10 }); },
  'lamp-post': (b, it) => { b.cyl(.05, .07, it.h, IRON, 0, 0, 0, { base: true, seg: 8 }); b.box(.26, .34, .26, '#fbeec2', 0, it.h + .1, 0); b.pyramid(.36, .2, .36, IRON, 0, it.h + .27, 0); },
  'flagpole': (b, it, c) => { b.cyl(.05, .08, it.h, '#d9d4cc', 0, 0, 0, { base: true, seg: 8 }); b.ball(.1, BRASS, 0, it.h + .05, 0); b.box(.2, .3, .2, '#b8b2a5', 0, .15, 0); b.quad(1.9, 1, paint(b, 'flag', 380, 200, PAINT.flag()), .97, it.h - .6, 0, {}); },
  'statue': (b, it) => { const c = it.color || '#6c5a3e', ph = it.pedestal || 1.4; b.box(it.w, ph, it.d, it.stone || '#d9d2c3', 0, ph / 2, 0); b.box(it.w + .15, .12, it.d + .15, it.stone || '#cfc6b4', 0, ph, 0); b.push(0, ph + .06, 0); figure(b, c, it.pose === 'seated'); b.pop(); },
  'pool': (b, it) => { const { w, d, h } = it; b.box(w, h, d, it.rim || '#d9d2c3', 0, h / 2, 0); b.box(w - .5, .02, d - .5, '#8fc0d8', 0, h + .005, 0, { ink: false }); b.box(w - .52, .1, d - .52, '#a9d3e6', 0, h - .03, 0, { tr: true, ink: false }); },
  'hedge': (b, it) => b.box(it.w, it.h, it.d, it.color || '#6a9a62', 0, it.h / 2, 0),
  'fence': (b, it) => railing(b, it.w, it.h, it.color || IRON),
  'gate': (b, it) => {   // two piers, an opening one walks through, and iron work over it
    const { w, d, h } = it, pw = it.pier || .9, open = w - 2 * pw, c = it.color || '#b5553f';
    for (const s of [-1, 1]) { const x = s * (w / 2 - pw / 2); b.box(pw, h, d, c, x, h / 2, 0); b.box(pw + .15, .25, d + .15, '#ece6da', x, h + .12, 0); b.ball(.22, '#ece6da', x, h + .45, 0); }
    b.box(open, .12, .12, IRON, 0, h - .2, 0); const pts = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; pts.push(-Math.cos(a) * open / 2, h - .2 + Math.sin(a) * .9, 0); if (i && i < 10) pts.push(-Math.cos(a) * open / 2, h - .2 + Math.sin(a) * .9, 0); } b.lines(pts);
  },
  'building': (b, it, c) => building(b, it, c),
  'path': (b, it) => { b.box(it.w, .03, it.d, it.color || '#d9cbb0', 0, .015, 0, { ink: false }); b.lines([-it.w / 2, .032, -it.d / 2, it.w / 2, .032, -it.d / 2, -it.w / 2, .032, it.d / 2, it.w / 2, .032, it.d / 2, -it.w / 2, .032, -it.d / 2, -it.w / 2, .032, it.d / 2, it.w / 2, .032, -it.d / 2, it.w / 2, .032, it.d / 2], '#b49f7c'); },
  'lawn': (b, it) => { b.box(it.w, .025, it.d, it.color || '#a9cf8f', 0, .012, 0, { ink: false }); const r = seeded((it.x * 3 + it.z) | 0), pts = []; for (let i = 0; i < it.w * it.d / 6; i++) { const x = (r() - .5) * it.w * .95, z = (r() - .5) * it.d * .95; pts.push(x - .06, .03, z, x, .1, z, x, .1, z, x + .05, .03, z); } b.lines(pts, '#6f9a5c'); },
  'gas-pump': (b, it) => { b.box(.5, 1.4, .4, it.color || '#c0503c', 0, .7, 0); b.box(.36, .3, .02, PAPER, 0, 1.1, .21, { ink: false }); b.ball(.2, PAPER, 0, 1.6, 0, { sz: .4 }); b.box(.4, .1, .45, '#8f8a80', 0, .05, 0); },
  'bike-rack': (b, it) => { const n = Math.max(1, Math.round(it.w / .5)); for (let i = 0; i < n; i++) { const x = -it.w / 2 + it.w * (i + .5) / n; b.box(.04, .7, .04, METAL, x, .35, -.25, { ink: false }); b.box(.04, .7, .04, METAL, x, .35, .25, { ink: false }); b.box(.04, .04, .54, METAL, x, .7, 0); } },
  'signboard': (b, it, c) => { for (const sx of [-1, 1]) b.box(.08, it.h, .08, DARK, sx * (it.w / 2 - .1), it.h / 2, 0); b.box(it.w, .75, .06, DARK, 0, it.h - .45, 0); if (it.text) { b.sign(c.text(it.text), it.w - .12, .63, 0, it.h - .45, .035, { bg: it.bg || PAPER }); b.sign(c.text(it.text), it.w - .12, .63, 0, it.h - .45, -.035, { ry: Math.PI, bg: it.bg || PAPER }); } },
  'marker': (b, it, c) => { b.box(.1, it.h - .4, .1, IRON, 0, (it.h - .4) / 2, 0); b.box(.7, .55, .08, '#2f4a3a', 0, it.h - .3, 0, { rx: -.25 }); if (it.text) b.sign(c.text(it.text), .62, .47, 0, it.h - .3, .05, { rx: -.25, bg: '#2f4a3a', fg: '#f3e9c6' }); },
  // on a wall: drawn on the surface z = 0, facing +z
  'blackboard': (b, it, c) => { const { w, h } = it, y = it.y || 1.5; b.box(w + .12, h + .12, .05, DARK, 0, y, .025); b.quad(w, h, paint(b, 'board:' + (it.text ? c.text(it.text) : ''), 512, Math.round(512 * h / w), PAINT.board(it.text ? c.text(it.text) : '')), 0, y, .055); b.box(w, .04, .08, DARK, 0, y - h / 2 - .06, .06); },
  'whiteboard': (b, it, c) => { const { w, h } = it, y = it.y || 1.5; b.box(w + .06, h + .06, .04, METAL, 0, y, .02); b.quad(w, h, paint(b, 'white:' + (it.text ? c.text(it.text) : ''), 512, Math.round(512 * h / w), PAINT.white(it.text ? c.text(it.text) : '')), 0, y, .045); },
  'window': (b, it) => { const { w, h } = it, y = it.y || 1.9, st = PANE[it.style] ? it.style : 'sash', px = Math.round(Math.min(256, 120 * w)), py = Math.round(px * h / w); b.quad(w, h, paint(b, 'pane:' + st + px + 'x' + py, px, py, PANE[st]), 0, y, .03); if (st === 'sash' || st === 'tall') b.box(w + .16, .06, .14, '#f4efe4', 0, y - h / 2 - .03, .07); },
  'frame': (b, it) => { const { w, h } = it, y = it.y || 1.7; b.box(w + .08, h + .08, .05, '#b8902f', 0, y, .025); b.quad(w, h, paint(b, 'portrait' + ((it.at * 7) | 0), 200, Math.round(200 * h / w), PAINT.portrait((it.at * 7) | 0)), 0, y, .052); },
  'mural': (b, it) => { const { w, h } = it, y = it.y || 3, px = Math.min(640, Math.round(110 * w)); b.quad(w, h, paint(b, 'mural' + (it.seed || 0) + px, px, Math.round(px * h / w), PAINT.mural(it.seed || 1)), 0, y, .03); },
  'tablet': (b, it) => { const { w, h } = it, y = it.y || 1.8; b.box(w + .1, h + .1, .06, '#d9d2c3', 0, y, .03); b.quad(w, h, paint(b, 'tablet' + ((it.at * 5) | 0), 160, Math.round(160 * h / w), PAINT.tablet((it.at * 5) | 0)), 0, y, .062); },
  'clock': (b, it) => { const s = it.w || .4, y = it.y || 2.4; b.quad(s, s, paint(b, 'clock', 128, 128, PAINT.clock()), 0, y, .03); },
  'flag': (b, it) => { const w = it.w || 1.5, h = it.h || .8, y = it.y || 2.2; b.quad(w, h, paint(b, 'flag', 380, 200, PAINT.flag()), 0, y, .03, { ink: true }); },
  'bulletin': (b, it) => { const { w, h } = it, y = it.y || 1.5; b.quad(w, h, paint(b, 'bulletin' + ((it.at * 3) | 0), 320, Math.round(320 * h / w), PAINT.bulletin((it.at * 3) | 0)), 0, y, .02); },
  'map': (b, it) => { const { w, h } = it, y = it.y || 1.7; b.quad(w, h, paint(b, 'map', 320, Math.round(320 * h / w), PAINT.map()), 0, y, .02); },
  'sign': (b, it, c) => { const { w, h } = it, y = it.y || 2.4; b.box(w + .06, h + .06, .04, it.frame || DARK, 0, y, .02); b.sign(c.text(it.text || { zh: '', en: '' }), w, h, 0, y, .045, { bg: it.bg, fg: it.fg }); },
  'banner': (b, it, c) => { const { w, h } = it, y = it.y || 2.6; b.box(w + .2, .05, .05, BRASS, 0, y + h / 2 + .03, .08); if (it.text) b.sign(c.text(it.text), w, h, 0, y, .07, { bg: it.color || '#a44a4a', fg: PAPER, lines: 3 }); else b.box(w, h, .02, it.color || '#a44a4a', 0, y, .07); },
  'curtain': (b, it) => { const { w, h } = it, n = Math.max(2, Math.round(w / .35)), y0 = it.y != null ? it.y - h / 2 : 0, c = it.color || '#a44a4a'; for (let i = 0; i < n; i++) b.cyl(.2, .2, h, c, -w / 2 + w * (i + .5) / n, y0, .2, { base: true, seg: 8, sz: .5, ink: i === 0 || i === n - 1 }); b.box(w + .3, .5, .3, '#7a3030', 0, y0 + h - .25, .2); },
  'radiator': (b, it) => { const w = it.w || 1, h = it.h, y = it.y || .45, n = Math.round(w / .08); b.box(w, .05, .16, '#e8e3d8', 0, y - h / 2, .1, { ink: false }); for (let i = 0; i < n; i++) b.box(.05, h, .14, '#e8e3d8', -w / 2 + w * (i + .5) / n, y, .09, { ink: i === 0 || i === n - 1 }); },
  'pilaster': (b, it, c) => { const w = it.w || .5, h = it.h || c.space.height; b.box(w, h, .12, it.color || '#ece6da', 0, h / 2, .06); b.box(w + .12, .25, .2, it.color || '#e3dccb', 0, h - .12, .1); },
  'wall-shelf': (b, it) => { const w = it.w || 1.2, y = it.y || 1.6; b.box(w, .04, .28, WOOD, 0, y, .14); books(b, w - .1, y + .02, .14, (it.at * 9) | 0, .2); },
  'hoop': (b, it) => { const y = it.y || 3.05; b.box(1.8, 1.05, .05, PAPER, 0, y + .45, .9); b.box(.6, .45, .051, '#c0503c', 0, y + .3, .9, { ink: false }); b.box(.12, .12, .9, IRON, 0, y + .45, .45); b.cyl(.23, .23, .03, '#e56b58', 0, y, 1.15, { seg: 16 }); },
  'alphabet': (b, it) => { const w = it.w || 4, h = it.h || .3, y = it.y || 2.55; b.quad(w, h, paint(b, 'abc', 1024, Math.round(1024 * h / w), PAINT.alphabet()), 0, y, .02); },
  'coat-hooks': (b, it) => { const w = it.w || 2, y = it.y || 1.4, n = Math.max(2, Math.round(w / .3)), pal = ['#e56b58', '#6d8ccf', '#f2b134', '#7cbf9b']; b.box(w, .1, .03, WOOD, 0, y, .015); for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; b.box(.03, .03, .1, BRASS, x, y, .06, { ink: false }); if (i % 2 === 0) b.box(.26, .5, .1, pal[i % pal.length], x, y - .3, .08); } },
  // from the ceiling: drawn hanging from y = 0
  'chandelier': (b, it) => { const r = (it.w || 1.2) / 2, drop = it.drop || 1.2; b.cyl(.015, .015, drop, IRON, 0, -drop, 0, { base: true, seg: 6, ink: false }); b.cyl(r, r, .05, BRASS, 0, -drop, 0, { seg: 20 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.cyl(.025, .025, .14, PAPER, Math.cos(a) * r, -drop + .03, Math.sin(a) * r, { base: true, seg: 6, ink: false }); b.ball(.03, '#ffd96e', Math.cos(a) * r, -drop + .2, Math.sin(a) * r); } },
  'pendant': (b, it) => { const drop = it.drop || 1; b.cyl(.01, .01, drop, IRON, 0, -drop, 0, { base: true, seg: 6, ink: false }); b.cyl(.08, .25, .22, it.color || '#e8dcc6', 0, -drop - .22, 0, { base: true, seg: 14 }); b.ball(.07, '#fff3c9', 0, -drop - .2, 0); },
  'hammerbeam': (b, it, c) => trusses(b, it.w || c.space.w, it.d || c.space.d, it.n, it.rise || (it.w || c.space.w) * .45, it.color),
  'bee': (b) => { b.ball(.07, '#f2c230', 0, .1, 0, { sx: 1.3, sy: .95, sz: .95, seg: 12 }); for (const x of [-.03, .04]) b.box(.022, .135, .135, INK, x, .1, 0, { ink: false }); b.ball(.045, '#3a2f2a', .095, .11, 0, { seg: 10 }); for (const s of [-1, 1]) b.ball(.06, '#eef6fb', -.01, .19, s * .045, { sx: .7, sy: .25, sz: 1, seg: 10, ink: true }); }
  /* KIT:END */
};
function P(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
/* hammerbeam trusses across x (span w), spaced along z over length d, standing on the wall tops (y = 0 here) */
export function trusses(b, w, d, n, rise, c) {
  c = c || '#6b4630'; n = n || Math.max(2, Math.round(d / 3.6));
  for (let i = 0; i < n; i++) {
    const z = -d / 2 + d * (i + .5) / n;
    for (const s of [-1, 1]) {
      const x0 = s * w / 2;
      b.box(.25, 1.6, .25, c, x0 - s * .12, -.8, z);                      // the wall post
      b.box(w * .16, .25, .25, c, x0 - s * w * .08, 0, z);                // the hammer beam
      b.push(x0 - s * w * .2, .3, z, 0, 0, s * -.75); b.box(.22, 1.2, .22, c, 0, 0, 0); b.pop();   // the brace
      b.push(x0 - s * w * .16, .1 + rise * .3, z); b.box(.22, rise * .6, .22, c, 0, 0, 0); b.pop();   // the hammer post
      b.push(x0 - s * w / 4, rise / 2, z, 0, 0, s * Math.atan2(rise, w / 2)); b.box(Math.hypot(w / 2, rise) + .2, .26, .24, c, 0, 0, 0); b.pop();   // the rafter
    }
    b.box(w * .38, .24, .24, c, 0, rise * .62, z);                        // the collar
    b.ball(.14, BRASS, 0, rise * .58 - .1, z);
  }
}

/* ---------------------------------------------------------------- the learner: a 1.15 m child, from the saved look
   Returns batches by part, each drawn in its own pivot frame: body (with head, hair, hat), legs and arms swing. */
export function figureParts(ch, atlas) {
  const mk = () => new Batch(atlas), body = mk(), legL = mk(), legR = mk(), armL = mk(), armR = mk();
  const skin = ch.skin, top = ch.top, bot = ch.bottom, hair = ch.hair, hatC = ch.hatColor;
  // legs hang from the hip (y = 0 in their own frame, the hip at .46)
  for (const b of [legL, legR]) { b.box(.11, .38, .12, ch.dress ? skin : bot, 0, -.2, 0); b.box(.13, .08, .19, '#3a2f2a', 0, -.42, .03); }
  // the body
  if (ch.dress) { body.cyl(.11, .23, .36, top, 0, .3, 0, { base: true, seg: 14 }); }
  else { body.box(.27, .1, .17, bot, 0, .48, 0); }
  body.cyl(.13, .15, .3, top, 0, .5, 0, { base: true, seg: 14 });
  body.cyl(.05, .05, .06, skin, 0, .79, 0, { base: true, seg: 8, ink: false });
  body.ball(.155, skin, 0, .97, 0, { seg: 16 });
  for (const x of [-.055, .055]) body.ball(.018, '#3a2f2a', x, .985, .145, { seg: 6 });
  body.box(.05, .012, .01, '#c0503c', 0, .925, .15, { ink: false });
  const hs = ch.hairStyle, crown = (sy) => body.ball(.168, hair, 0, .985, -.01, { seg: 16, th: Math.PI * sy });
  if (hs === 'short') crown(.5);
  else if (hs === 'bob') { crown(.52); body.box(.34, .2, .2, hair, 0, .93, -.06); }
  else if (hs === 'bun') { crown(.5); body.ball(.075, hair, 0, 1.12, -.09, { seg: 10 }); }
  else if (hs === 'long') { crown(.52); body.box(.32, .38, .1, hair, 0, .84, -.12); }
  const hat = ch.hat, hy = 1.04;
  if (hat === 'cap') { body.ball(.175, hatC, 0, hy - .03, -.01, { seg: 16, th: Math.PI * .45 }); body.box(.2, .02, .16, hatC, 0, hy - .02, .17); }
  else if (hat === 'straw') { body.cyl(.32, .32, .02, hatC, 0, hy - .02, 0, { seg: 20 }); body.cyl(.13, .16, .11, hatC, 0, hy - .02, 0, { base: true, seg: 14 }); body.cyl(.162, .162, .03, '#c0503c', 0, hy, 0, { base: true, seg: 14, ink: false }); }
  else if (hat === 'bobble') { body.ball(.18, hatC, 0, hy - .06, 0, { seg: 16, th: Math.PI * .5 }); body.cyl(.18, .18, .05, hatC, 0, hy - .07, 0, { base: true, seg: 16 }); body.ball(.06, PAPER, 0, hy + .14, 0, { seg: 10 }); }
  else if (hat === 'helmet') { body.ball(.19, hatC, 0, hy - .07, 0, { seg: 16, th: Math.PI * .5 }); body.cyl(.23, .23, .02, hatC, 0, hy - .07, .02, { seg: 18 }); }
  // arms hang from the shoulder (y = 0 in their own frame, the shoulder at .76)
  for (const b of [armL, armR]) { b.box(.08, .28, .09, top, 0, -.13, 0); b.ball(.045, skin, 0, -.3, 0, { seg: 8 }); }
  return { body, legL, legR, armL, armR, hip: .46, shoulder: .76, shoulderX: .18, hipX: .075, height: 1.15 };
}
/* the name tag: a small painted label */
export function nameTag(name) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); x.font = `800 44px ${FONT}`; const w = Math.min(512, Math.ceil(x.measureText(name).width) + 48); cv.width = w; cv.height = 72;
  x.fillStyle = PAPER; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.roundRect(3, 3, w - 6, 66, 20); x.fill(); x.stroke();
  x.font = `800 44px ${FONT}`; x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, w / 2, 38);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return { tex, aspect: w / 72 };
}
export const SHAPES = S;
