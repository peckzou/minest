/* Type Workshop 2.0 — pure digital Holo Workbench, the third complete workspace.
   Everything on it is light, and everything is a control the hand operates:
     left    three decks — 01 material, 02 typeface, 03 colour. Tap a sample or slide a finger along the row;
             the amber LOCK key on the open deck commits the step and sends it into the core.
     centre  the Item as a layered assembly (chassis · material · type · colour · frame). Tap it or pull the
             EXPLODE rail to take it apart into a labelled exploded view; drag it to turn it.
     right   the status gates 01–04 (tap the open gate to lock it), the progress meter, the craft's four tools.
     front   the process key, the FABRICATE ignition, the explode rail.
     floor   the process dial: the fourteen crafts on a ring. Tap a key, or drag the ring and let go.
   It follows the Holo Console MK II (holo-lab-2): gimbal rings, a geodesic shell, a scan plane, lettered bands,
   a shock ring on every commit, inertia on what is thrown.
   The page owns the production state. This file reads it through getState() and asks for changes through
   onAction(id) (material | font | color | confirm | fabricate) and onCraft(id); explode is the console's own view. */
import { FONT_FACES, materialsFor } from './craft-setup-2.js';
import { KITS } from './toolkits.js';

export const HOLO_CONTROLS = ['material', 'font', 'color', 'confirm', 'fabricate', 'explode'];
export const HOLO_CRAFTS = ['neon', 'print', 'carve', 'install', 'jelly', 'blocks', 'build', 'ice', 'stone', 'rune', 'grow', 'card', 'orb', 'trophy'];
export const HOLO_PALETTE = ['#42d7ff', '#ff5a2a', '#ffb24e', '#52ff9a', '#c77dff', '#ff4f8b', '#f4f1e6'];     // the page's holo colours, in its order
export const CRAFT_ZH = { neon: '霓虹', print: '打印', carve: '雕刻', install: '灯牌', jelly: '果冻', blocks: '积木', build: '砌筑', ice: '冰雕', stone: '石刻', rune: '符文', grow: '生长', card: '卡片', orb: '水晶球', trophy: '奖杯' };
export const LAYERS = [['CHASSIS', '底座'], ['MATERIAL', '材质'], ['TYPE', '字体'], ['COLOR', '颜色'], ['FRAME', '封装']];
export function radialPose(i, n, r = 1) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return { x: Math.cos(a) * r, z: Math.sin(a) * r, a }; }
/* how many single steps forward bring a cyclic selector from `from` to `to` */
export function stepsTo(from, to, n) { return n > 0 ? (((to - from) % n) + n) % n : 0; }
/* the option a sideways drag of dx px lands on, starting from option `start` */
export function scrubIndex(start, dx, pitchPx, n) { return Math.max(0, Math.min(n - 1, start + Math.round(dx / Math.max(1, pitchPx)))); }

const TAU = Math.PI * 2, CY = 0x42d7ff, AM = 0xffac45, GR = 0x52ff9a, ICE = 0xbff0ff;
const MONO = 'ui-monospace,Menlo,Consolas,monospace', SANS = '"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const hex = c => '#' + ('000000' + (c >>> 0).toString(16)).slice(-6);

export function installHoloConsole(ctx) {
  const { THREE, scene, reduce, getState, onAction, onCraft, at } = ctx;
  const root = new THREE.Group(); root.position.set(at.x, 0, at.z); scene.add(root); root.visible = false;
  const pickables = [], hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const state = { active: false, explode: false, explodeA: 0, pulse: 0, selectedCraft: 'neon', tool: 0 };
  const ease = dt => (reduce ? 1 : 1 - Math.exp(-dt));

  /* ───────── light primitives ───────── */
  const glow = (color, opacity = 1, extra) => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, extra));
  const lineMat = (color, opacity = 1) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const add = (parent, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };
  const flat = (geo, mat, parent, x, y, z) => { const m = add(parent, new THREE.Mesh(geo, mat), x, y, z); m.rotation.x = -Math.PI / 2; return m; };
  function arcs(r, w, list, mat) { const g = new THREE.Group(); for (const [s, l] of list) g.add(new THREE.Mesh(new THREE.RingGeometry(r - w / 2, r + w / 2, Math.max(8, Math.round(l * 160)), 1, s * TAU, l * TAU), mat)); return g; }
  function ticks(r, n, len, every, mat) {
    const p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, l = i % every === 0 ? len * 2.2 : len, c = Math.cos(a), s = Math.sin(a); p.set([c * r, s * r, 0, c * (r + l), s * (r + l), 0], i * 6); }
    return new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), mat);
  }
  function outline(w, h, mat, cut = 0.04) {      // a chamfered rectangle outline in XY
    const x = w / 2, y = h / 2, pts = [[-x + cut, y], [x, y], [x, -y + cut], [x - cut, -y], [-x, -y], [-x, y - cut], [-x + cut, y]];
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], p[1], 0))), mat);
  }
  /* a plate of light whose face is a canvas, redrawn only when its key changes */
  function plate(w, h, pw, ph, opacity = 0.9) {
    const c = document.createElement('canvas'); c.width = pw; c.height = ph;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(0xffffff, opacity, { map: tex }));
    let key = null;
    m.userData.base = opacity;
    m.draw = (k, fn) => { if (k === key) return; key = k; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pw, ph); fn(x, pw, ph); tex.needsUpdate = true; };
    return m;
  }
  function frame(x, W, H, color, fill = 'rgba(8,30,42,.55)', cut = 14, lw = 3) {
    x.beginPath(); x.moveTo(cut, 2); x.lineTo(W - 2, 2); x.lineTo(W - 2, H - cut); x.lineTo(W - cut, H - 2); x.lineTo(2, H - 2); x.lineTo(2, cut); x.closePath();
    x.fillStyle = fill; x.fill(); x.strokeStyle = color; x.lineWidth = lw; x.stroke();
  }
  function hit(parent, w, h, d, data, x = 0, y = 0, z = 0) { const m = add(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat), x, y, z); m.userData.holo = data; pickables.push(m); return m; }
  function unpick(m) { const i = pickables.indexOf(m); if (i >= 0) pickables.splice(i, 1); if (m.parent) m.parent.remove(m); m.geometry.dispose(); }

  /* ───────── the floor: a dark disc, dial rings, the process ring ───────── */
  const floor = new THREE.Group(); root.add(floor);
  flat(new THREE.CircleGeometry(3.3, 96), new THREE.MeshBasicMaterial({ color: 0x02080c, transparent: true, opacity: 0.92 }), floor, 0, 0.02, 0);
  const dial = add(floor, new THREE.Group(), 0, 0.05, 0); dial.rotation.x = -Math.PI / 2;
  dial.add(arcs(3.12, 0.05, [[0.02, 0.21], [0.27, 0.08], [0.4, 0.3], [0.74, 0.05], [0.82, 0.14]], glow(CY, 0.5)));
  dial.add(arcs(3.24, 0.008, [[0, 1]], glow(CY, 0.3)));
  dial.add(ticks(2.9, 120, 0.035, 5, lineMat(CY, 0.5)));
  const dial2 = add(floor, new THREE.Group(), 0, 0.055, 0); dial2.rotation.x = -Math.PI / 2;
  dial2.add(arcs(1.7, 0.02, [[0, 0.12], [0.18, 0.3], [0.55, 0.06], [0.66, 0.26]], glow(AM, 0.6)));
  dial2.add(arcs(1.15, 0.012, [[0.05, 0.34], [0.45, 0.1], [0.6, 0.22], [0.88, 0.07]], glow(CY, 0.55)));
  dial2.add(ticks(1.24, 72, 0.03, 6, lineMat(CY, 0.35)));
  flat(new THREE.CircleGeometry(0.62, 48), glow(CY, 0.05), floor, 0, 0.06, 0);
  // the projection cone from the floor emitter up to the Item
  const cone = add(root, new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.4, 1.25, 48, 1, true), glow(CY, 0.05)), 0, 0.7, 0);

  /* ───────── the rig around the Item ───────── */
  const CORE_Y = at.y || 1.68;
  const core = add(root, new THREE.Group(), 0, CORE_Y, 0);
  const rings = [
    { r: 1.5, tilt: 0.1, yaw: 0, w: 0.1, col: CY, arcs: [[0.02, 0.2], [0.27, 0.08], [0.4, 0.3], [0.74, 0.05], [0.82, 0.14]], n: 120 },
    { r: 1.62, tilt: 0.52, yaw: 0.6, w: -0.07, col: AM, arcs: [[0, 0.12], [0.18, 0.3], [0.55, 0.06], [0.66, 0.26]], n: 84 },
    { r: 1.74, tilt: -0.44, yaw: -0.5, w: 0.045, col: CY, arcs: [[0.05, 0.34], [0.45, 0.1], [0.6, 0.22], [0.88, 0.07]], n: 60 },
  ];
  for (const R of rings) {
    const hold = new THREE.Group(); hold.rotation.set(Math.PI / 2 + R.tilt, 0, R.yaw, 'ZXY'); core.add(hold);
    R.spin = new THREE.Group(); hold.add(R.spin);
    R.spin.add(arcs(R.r, 0.018, R.arcs, glow(R.col, 0.6)));
    R.spin.add(arcs(R.r + 0.05, 0.005, [[0, 1]], glow(R.col, 0.2)));
    R.spin.add(ticks(R.r - 0.06, R.n, 0.018, 6, lineMat(R.col, 0.45)));
    R.spin.add(new THREE.Mesh(new THREE.RingGeometry(R.r - 0.025, R.r + 0.025, 12, 1, 0, 0.06), glow(0xffffff, 0.9)));      // a bright runner
  }
  const shell = add(core, new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.36, 1)), lineMat(CY, 0.05)));
  shell.scale.set(1, 0.7, 1);
  const scan = add(core, new THREE.Group());
  flat(new THREE.RingGeometry(1.3, 1.33, 96), glow(ICE, 0.5), scan, 0, 0, 0);
  flat(new THREE.CircleGeometry(1.3, 72), glow(CY, 0.035), scan, 0, 0, 0);
  // lettered band behind the Item (read from inside the cylinder)
  function bandTex(text, color) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 48; const x = c.getContext('2d');
    x.font = '600 24px ' + MONO; x.textBaseline = 'middle'; x.fillStyle = color;
    const w = x.measureText(text).width, n = Math.max(1, Math.floor(2048 / w)), step = 2048 / n;
    for (let i = 0; i < n; i++) x.fillText(text, i * step, 26);
    x.globalAlpha = 0.6; x.fillRect(0, 2, 2048, 2); x.fillRect(0, 44, 2048, 2);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t;
  }
  const bands = [[2.05, 0.92, 0.11, 'MINEST · DIGITAL FABRICATION CORE · TYPE WORKSHOP 2.0 · ', '#42d7ff', 0.4, 0.05], [2.2, -0.62, 0.08, 'MATERIAL ▸ TYPEFACE ▸ COLOR ▸ FABRICATE ▸ ', '#ffac45', 0.34, -0.035]].map(([r, y, h, text, color, op, speed]) => {
    const m = add(core, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true, Math.PI * 0.5, Math.PI), glow(0xffffff, op, { map: bandTex(text, color), side: THREE.BackSide })), 0, y, 0);
    m.userData.speed = speed; return m;
  });
  // the shock ring fired on every commit
  const shock = flat(new THREE.RingGeometry(0.96, 1, 96), glow(0xffc47a, 0), core, 0, 0, 0); let shockT = 9, shockCol = 0xffc47a;
  function fire(color = 0xffc47a) { shockT = 0; shockCol = color; state.pulse = 1; }
  // sparks drifting through the projection
  const SP = 220, spPos = new Float32Array(SP * 3);
  for (let j = 0; j < SP; j++) { const r = 0.5 + Math.random() * 2.4, a = Math.random() * TAU; spPos.set([Math.cos(a) * r, (Math.random() - 0.5) * 2.6, Math.sin(a) * r], j * 3); }
  const sparks = add(core, new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spPos, 3)), new THREE.PointsMaterial({ color: 0x9fe8ff, size: 0.022, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })));
  // progress: 48 segments round the Item, quarter marks at the four steps
  const meter = add(core, new THREE.Group()), SEG = 48, segs = [];
  for (let i = 0; i < SEG; i++) { const a0 = Math.PI / 2 - (i + 0.9) / SEG * TAU; const m = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.25, 3, 1, a0, 0.8 / SEG * TAU), glow(CY, 0.12)); meter.add(m); segs.push(m); }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 2 - i / 4 * TAU; const m = add(meter, new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.12), glow(AM, 0.8)), Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); m.rotation.z = a - Math.PI / 2; }

  /* ───────── the Item: five layers that come apart ───────── */
  const item = add(core, new THREE.Group()); const IW = 1.5, IH = 0.6;
  const layerTex = (pw, ph) => { const c = document.createElement('canvas'); c.width = pw; c.height = ph; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t }; };
  const hatch = layerTex(256, 128); { const x = hatch.c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 0, 256, 128); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; for (let i = -128; i < 256; i += 14) { x.beginPath(); x.moveTo(i, 128); x.lineTo(i + 128, 0); x.stroke(); } x.lineWidth = 6; x.strokeRect(3, 3, 250, 122); hatch.t.needsUpdate = true; }
  const glyph = layerTex(1024, 384), glyphLine = layerTex(1024, 384);
  const layers = LAYERS.map((names, i) => {
    const g = add(item, new THREE.Group()); const L = { g, i, names, mats: [] };
    const use = m => { m.userData.base = m.opacity; L.mats.push(m); return m; };
    if (i === 0) {
      g.add(outline(IW, IH, use(lineMat(CY, 0.9)), 0.07));
      const p = [], nx = 12, ny = 5; for (let k = 1; k < nx; k++) { const x = -IW / 2 + k * IW / nx; p.push(x, -IH / 2, 0, x, IH / 2, 0); } for (let k = 1; k < ny; k++) { const y = -IH / 2 + k * IH / ny; p.push(-IW / 2, y, 0, IW / 2, y, 0); }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), use(lineMat(CY, 0.22))));
    } else if (i === 1) { L.face = add(g, new THREE.Mesh(new THREE.PlaneGeometry(IW * 0.96, IH * 0.9), use(glow(0xffffff, 0.42, { map: hatch.t })))); }
    else if (i === 2) { L.face = add(g, new THREE.Mesh(new THREE.PlaneGeometry(IW * 0.94, IW * 0.94 * 384 / 1024), use(glow(0xffffff, 0.95, { map: glyph.t })))); }
    else if (i === 3) { L.face = add(g, new THREE.Mesh(new THREE.PlaneGeometry(IW * 0.94, IW * 0.94 * 384 / 1024), use(glow(CY, 0.9, { map: glyphLine.t })))); }
    else {
      g.add(outline(IW * 1.08, IH * 1.18, use(lineMat(AM, 0.9)), 0.09));
      L.bolts = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => { const b = add(g, new THREE.Mesh(new THREE.RingGeometry(0.018, 0.034, 6), use(glow(AM, 0.95))), sx * IW * 0.5, sy * IH * 0.53, 0); b.userData.dir = [sx, sy]; return b; });
    }
    // its call-out: a leader up to a name plate, shown as the assembly opens
    L.tag = plate(0.62, 0.115, 400, 74, 0); add(g, L.tag, -IW / 2 + 0.31, IH / 2 + 0.16 + i * 0.135, 0);
    L.lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-IW / 2 + 0.02, IH / 2, 0), new THREE.Vector3(-IW / 2 + 0.02, IH / 2 + 0.1 + i * 0.135, 0)]), lineMat(i === 4 ? AM : CY, 0)); g.add(L.lead);
    return L;
  });
  const itemHit = hit(core, IW * 1.05, IH * 1.25, 0.5, { type: 'item' });
  // four tool emitters at the corners of the cage: the armed one keeps a beam on the Item
  const emitters = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy], i) => {
    const g = add(core, new THREE.Group(), sx * 1.02, sy * 0.62, 0.12);
    const head = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 4, 1, true), glow(AM, 0.5))); head.rotation.z = Math.atan2(-sy * 0.62, -sx * 1.02) - Math.PI / 2;
    const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-sx * 0.42, -sy * 0.4, -0.1)]), lineMat(AM, 0)); g.add(beam);
    return { g, head, beam, i };
  });
  // the packet that carries a locked choice from its deck into the core
  const packet = add(root, new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glow(0xffffff, 0))); const packetLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineMat(AM, 0)); root.add(packetLine);
  const pk = { t: 9, from: new THREE.Vector3(), to: new THREE.Vector3(0, CORE_Y, 0) };

  /* ───────── the slate: the word and what the hand should do next ───────── */
  const slate = plate(2.3, 0.72, 1024, 320, 0.85); add(root, slate, 0, 3.22, -1.15); slate.rotation.x = -0.1;

  /* ───────── left: the three decks ───────── */
  const leftG = add(root, new THREE.Group()), rightG = add(root, new THREE.Group());
  const DECK_W = 1.7, DECKS = [['material', 'MATERIAL', '材质'], ['font', 'TYPEFACE', '字体'], ['color', 'COLOR', '颜色']];
  const decks = DECKS.map(([kind, en, zh], idx) => {
    const g = add(leftG, new THREE.Group(), -2.5, 2.95 - idx * 0.72, 0.1); g.rotation.y = 0.34;
    const D = { kind, en, zh, idx, g, tiles: [], n: 0, sel: 0, selX: 0, on: 0, y0: 2.95 - idx * 0.72 };
    D.head = plate(1.24, 0.2, 620, 100); add(g, D.head, -DECK_W / 2 + 0.62, 0.27, 0);
    hit(g, 1.24, 0.22, 0.08, { type: 'status', i: idx }, -DECK_W / 2 + 0.62, 0.27, 0);
    D.rail = add(g, new THREE.Mesh(new THREE.PlaneGeometry(DECK_W, 0.006), glow(CY, 0.5)), 0, -0.27, 0);
    D.cursor = add(g, outline(0.3, 0.4, lineMat(0xffffff, 0.9), 0.03), 0, -0.05, 0.02);
    D.row = add(g, new THREE.Group(), 0, -0.05, 0);
    return D;
  });
  function setOptions(D, list) {      // list: [{ label, draw(x, W, H) }]
    for (const t of D.tiles) { unpick(t.hit); D.row.remove(t.m); t.m.geometry.dispose(); t.m.material.map.dispose(); t.m.material.dispose(); }
    D.tiles = []; D.n = list.length; const pitch = D.pitch = DECK_W / D.n, tw = Math.min(0.36, pitch * 0.94);
    list.forEach((o, i) => {
      const m = plate(tw, 0.38, 180, 190, 0.5); add(D.row, m, -DECK_W / 2 + pitch * (i + 0.5), 0, 0);
      m.draw('o', (x, W, H) => o.draw(x, W, H));
      D.tiles.push({ m, x: m.position.x, lift: 0, hit: hit(D.row, pitch, 0.42, 0.1, { type: 'opt', kind: D.kind, i }, m.position.x, 0, 0) });
    });
    D.cursor.scale.x = tw / 0.3 * 1.08;
  }
  const tileName = (x, W, H, text, color = '#d9f6ff') => { x.fillStyle = color; x.font = '600 25px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = String(text); while (s.length > 1 && x.measureText(s).width > W - 8) s = s.slice(0, -1); x.fillText(s, W / 2, H - 26); };
  function materialTiles(mode) {
    return materialsFor(mode).map(m => ({ draw(x, W, H) {
      const cx = W / 2, cy = 72, r = 56; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath();
      const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, hex(m.color)); g.addColorStop(1, hex(m.color)); x.fillStyle = g; x.globalAlpha = 0.85; x.fill(); x.globalAlpha = 1;
      x.strokeStyle = '#bff0ff'; x.lineWidth = 4; x.stroke(); x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; for (let k = -W; k < W; k += 16) { x.beginPath(); x.moveTo(k, 140); x.lineTo(k + 140, 0); x.stroke(); } x.restore();
      tileName(x, W, H, m.zh);
    } }));
  }
  function fontTiles() {
    return FONT_FACES.map(f => ({ draw(x, W, H) {
      frame(x, W, 132, '#42d7ff', 'rgba(8,30,42,.5)', 12, 3);
      x.save(); x.translate(W / 2, 70); x.transform(f.sx, 0, f.slant * -2.2, 1, 0, 0); x.fillStyle = '#fff'; x.font = '800 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Aa', 0, 0); x.restore();
      tileName(x, W, H, f.zh);
    } }));
  }
  function colorTiles() {
    return HOLO_PALETTE.map(c => ({ draw(x, W, H) {
      const cx = W / 2, cy = 80; const g = x.createRadialGradient(cx, cy, 4, cx, cy, 78); g.addColorStop(0, '#fff'); g.addColorStop(0.3, c); g.addColorStop(0.62, c); g.addColorStop(0.66, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 160);
      x.strokeStyle = c; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 70, 0, TAU); x.stroke();
      x.fillStyle = c; x.font = '600 20px ' + MONO; x.textAlign = 'center'; x.fillText(c.slice(1).toUpperCase(), cx, H - 12);
    } }));
  }
  setOptions(decks[1], fontTiles()); setOptions(decks[2], colorTiles());
  // the LOCK key rides on whichever deck is open
  const lock = new THREE.Group(); lock.plate = plate(0.42, 0.2, 252, 120); lock.add(lock.plate); hit(lock, 0.44, 0.24, 0.1, { type: 'action', id: 'confirm' });
  lock.plate.draw('k', (x, W, H) => { frame(x, W, H, '#ffac45', 'rgba(80,44,6,.6)', 14, 5); x.fillStyle = '#ffe2b0'; x.font = '800 34px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('锁定 ▸', W / 2, 44); x.font = '600 20px ' + MONO; x.fillStyle = '#ffac45'; x.fillText('LOCK STEP', W / 2, 90); });
  add(decks[0].g, lock, DECK_W / 2 - 0.21, 0.27, 0.02);

  /* ───────── right: status gates, progress, tools ───────── */
  const statusG = add(rightG, new THREE.Group(), 2.5, 0, 0.1); statusG.rotation.y = -0.34;
  const statusTitle = plate(1.4, 0.16, 700, 80, 0.8); add(statusG, statusTitle, 0, 3.2, 0);
  statusTitle.draw('t', (x, W, H) => { x.fillStyle = '#42d7ff'; x.font = '700 30px ' + MONO; x.textBaseline = 'middle'; x.fillText('STATUS · 状态 / 进度', 6, H / 2); x.fillRect(0, H - 6, W, 3); });
  const GATES = [['01', '材质', 'MATERIAL'], ['02', '字体', 'TYPEFACE'], ['03', '颜色', 'COLOR'], ['04', '制作', 'FABRICATE']];
  const gates = GATES.map((names, i) => { const m = plate(1.4, 0.25, 700, 125); add(statusG, m, 0, 2.93 - i * 0.29, 0); hit(statusG, 1.4, 0.27, 0.08, { type: 'status', i }, 0, 2.93 - i * 0.29, 0); return { m, names, on: 0 }; });
  const bars = []; for (let i = 0; i < 16; i++) bars.push(add(statusG, new THREE.Mesh(new THREE.PlaneGeometry(1.4 / 16 * 0.78, 0.1), glow(CY, 0.12)), -0.7 + 1.4 / 16 * (i + 0.5), 1.79, 0));
  const pct = plate(1.4, 0.14, 700, 70, 0.85); add(statusG, pct, 0, 1.65, 0);
  const tools = [0, 1, 2, 3].map(i => { const x = -0.36 + (i % 2) * 0.72, y = 1.4 - Math.floor(i / 2) * 0.26; const m = plate(0.68, 0.22, 408, 132); add(statusG, m, x, y, 0); hit(statusG, 0.7, 0.24, 0.08, { type: 'tool', i }, x, y, 0); return { m, on: 0 }; });

  /* ───────── front desk: process key · FABRICATE · explode rail ───────── */
  const desk = add(root, new THREE.Group(), 0, 0.96, 1.5); desk.rotation.x = -0.5;
  const procKey = plate(0.86, 0.3, 516, 180); add(desk, procKey, -1.12, 0, 0); hit(desk, 0.88, 0.32, 0.1, { type: 'process' }, -1.12, 0, 0);
  const fab = add(desk, new THREE.Group()); fab.face = plate(0.98, 0.36, 588, 216, 0.95); fab.add(fab.face); hit(fab, 1.0, 0.4, 0.12, { type: 'action', id: 'fabricate' });
  fab.halo = add(fab, outline(1.06, 0.44, lineMat(GR, 0.5), 0.06));
  const rail = add(desk, new THREE.Group(), 1.12, 0, 0), RAIL_W = 0.66;
  rail.label = plate(0.86, 0.13, 516, 78, 0.85); add(rail, rail.label, 0, 0.11, 0);
  rail.label.draw('l', (x, W, H) => { x.fillStyle = '#ffac45'; x.font = '700 30px ' + SANS; x.textBaseline = 'middle'; x.fillText('爆炸图 EXPLODED VIEW', 4, H / 2); });
  add(rail, new THREE.Mesh(new THREE.PlaneGeometry(RAIL_W, 0.012), glow(AM, 0.55)), 0, -0.06, 0);
  for (let i = 0; i <= 10; i++) add(rail, new THREE.Mesh(new THREE.PlaneGeometry(0.006, i % 5 ? 0.04 : 0.08), glow(AM, 0.6)), -RAIL_W / 2 + i * RAIL_W / 10, -0.06, 0);
  rail.fill = add(rail, new THREE.Mesh(new THREE.PlaneGeometry(1, 0.03), glow(AM, 0.7)), 0, -0.06, 0.005);
  rail.knob = add(rail, new THREE.Mesh(new THREE.CircleGeometry(0.055, 6), glow(0xffe2b0, 0.95)), -RAIL_W / 2, -0.06, 0.01);
  hit(rail, 0.9, 0.34, 0.1, { type: 'explode' }, 0, 0, 0);

  /* ───────── the process dial: fourteen crafts on a ring ───────── */
  const ring = add(root, new THREE.Group(), 0, 0.42, 0), RING_R = 2.52, N = HOLO_CRAFTS.length, FOLD = 0.5;
  const ringS = { rot: 0, vel: 0, held: false };
  flat(new THREE.RingGeometry(RING_R - 0.33, RING_R - 0.325, 96), glow(CY, 0.5), ring, 0, -0.12, 0); flat(new THREE.RingGeometry(RING_R + 0.3, RING_R + 0.305, 96), glow(CY, 0.3), ring, 0, -0.12, 0);
  const craftKeys = HOLO_CRAFTS.map((id, i) => {
    const a = i / N * TAU, g = add(ring, new THREE.Group(), Math.sin(a) * RING_R, 0, Math.cos(a) * RING_R); g.rotation.y = a;
    const p = plate(0.62, 0.3, 372, 180, 0.5); p.rotation.x = -0.75; g.add(p);
    p.draw('k', (x, W, H) => { frame(x, W, H, '#42d7ff', 'rgba(8,30,42,.55)', 18, 4); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '800 60px ' + SANS; x.fillText(CRAFT_ZH[id] || id, W / 2, 70); x.fillStyle = '#7fe3ff'; x.font = '600 30px ' + MONO; x.fillText(id.toUpperCase(), W / 2, 138); });
    const h = hit(g, 0.66, 0.3, 0.34, { type: 'craft', id }); h.rotation.x = -0.75;
    return { id, g, p, a, on: 0 };
  });

  root.traverse(o => { o.userData.noNav = true; });

  /* ───────── what the page knows ───────── */
  const STEP = { material: 0, font: 1, color: 2 }, read = () => (getState ? getState() : null) || {};
  let shown = '', hideItem = false, hideK = 0, made = false, liftK = 0, lastMode = null, lastStep = -1, lastFab = false, doneT = 9, bootT = 0, colorIdx = 0;
  function indexOf(kind, st) {
    const s = st.setup || {};
    if (kind === 'material') return Math.max(0, materialsFor(st.mode).findIndex(m => m.id === s.material));
    if (kind === 'font') return Math.max(0, FONT_FACES.findIndex(f => f.id === s.font));
    const i = HOLO_PALETTE.indexOf(String(s.color || st.colorHex || '').toLowerCase()); if (i >= 0) colorIdx = i; return s.color && i < 0 ? -1 : colorIdx;
  }
  /* the page cycles a selector one step at a time; going to option i is that many steps */
  function goTo(kind, i) {
    const st = read(), s = st.setup || {}; if (!onAction) return;
    if (st.fab || s.ready || s.step !== STEP[kind]) { onAction(kind); return; }     // the page says why not
    const n = decks[STEP[kind]].n, k = stepsTo(indexOf(kind, st), i, n);
    for (let j = 0; j < k; j++) onAction(kind);
    if (kind === 'color') colorIdx = i;
    if (k) state.pulse = 0.5;
  }
  function setExplode(v) { state.explodeT = clamp(v, 0, 1); const on = state.explodeT > 0.5; if (on !== state.explode) { state.explode = on; fire(0x9fefff); } }

  /* ───────── the hand: tap, slide, throw ───────── */
  let ptr = null, gesture = null; const spin = { yaw: 0, vel: 0 };
  const unitPx = () => (innerWidth < innerHeight ? innerHeight / 12.3 : innerHeight / 5.9);      // css px per metre at the console
  function tap(u) {
    const st = read(), s = st.setup || {};
    if (u.type === 'opt') goTo(u.kind, u.i);
    else if (u.type === 'action') { if (onAction) onAction(u.id); state.pulse = 1; }
    else if (u.type === 'status') { if (onAction) onAction(u.i === 3 ? 'fabricate' : !s.ready && u.i === s.step ? 'confirm' : DECKS[u.i][0]); state.pulse = 0.6; }
    else if (u.type === 'craft') { if (onCraft && u.id !== read().mode) onCraft(u.id); state.pulse = 1; }   // the craft already in hand keeps its setup
    else if (u.type === 'process') { if (onCraft) onCraft(HOLO_CRAFTS[(HOLO_CRAFTS.indexOf(st.mode) + 1) % N]); state.pulse = 1; }
    else if (u.type === 'explode' || u.type === 'item') setExplode(state.explode ? 0 : 1);
    else if (u.type === 'tool') { state.tool = state.tool === u.i ? -1 : u.i; state.pulse = 0.5; }
    return true;
  }
  function dragStart(G) {
    const u = G.u, st = read();
    if (u.type === 'opt') G.start = u.i;
    else if (u.type === 'craft') { ringS.held = true; ringS.vel = 0; G.rot0 = ringS.rot; }
    else if (u.type === 'explode') G.e0 = state.explodeT || 0;
    else if (u.type === 'item') { G.yaw0 = spin.yaw; spin.vel = 0; spin.held = true; }
    G.mode = st.mode;
  }
  function dragMove(G, e) {
    const u = G.u, dx = e.clientX - G.x0, k = unitPx();
    if (u.type === 'opt') { const D = decks[STEP[u.kind]], i = scrubIndex(G.start, dx, D.pitch * k, D.n); if (i !== G.at) { G.at = i; goTo(u.kind, i); } }
    else if (u.type === 'craft') { const r = G.rot0 + dx / (k * RING_R * (ringS.fold || FOLD)); ringS.vel = (r - ringS.rot) * 60; ringS.rot = r; }
    else if (u.type === 'explode') setExplode(G.e0 + dx / (k * RAIL_W));
    else if (u.type === 'item') { const y = G.yaw0 + dx / (k * 0.9); spin.vel = (y - spin.yaw) * 60; spin.yaw = y; }
  }
  function dragEnd(G) {
    const u = G.u;
    if (u.type === 'craft') { ringS.held = false; ringS.vel = reduce ? 0 : clamp(ringS.vel, -6, 6); ringS.settle = true; }
    else if (u.type === 'item') { spin.held = false; spin.vel = reduce ? 0 : clamp(spin.vel, -8, 8); }
  }
  function select(obj) {
    const u = obj && obj.userData && obj.userData.holo; if (!u) return false;
    const live = ptr && performance.now() - ptr.t < 120;
    if (!live) return tap(u);                     // called from code: a plain tap
    gesture = { u, id: ptr.id, x0: ptr.x, y0: ptr.y, moved: false };
    return true;
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', e => { ptr = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; }, true);
    window.addEventListener('pointermove', e => {
      const G = gesture; if (!G || e.pointerId !== G.id) return;
      if (!G.moved && Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 7) { G.moved = true; dragStart(G); }
      if (G.moved) dragMove(G, e);
    }, true);
    const end = e => { const G = gesture; if (!G || e.pointerId !== G.id) return; gesture = null; if (G.moved) dragEnd(G); else if (e.type === 'pointerup') tap(G.u); };
    window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
  }

  /* ───────── faces ───────── */
  function drawWord(st, face) {
    for (const [L, stroke] of [[glyph, false], [glyphLine, true]]) {
      const x = L.c.getContext('2d'), W = 1024, H = 384, word = String(st.word || 'ITEM').slice(0, 14);
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.font = '800 220px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle';
      const w = x.measureText(word).width * face.sx, k = Math.min(1, 900 / Math.max(1, w));
      x.translate(W / 2, H / 2 + 8); x.transform(face.sx * k, 0, face.slant * -2.2 * k, k, 0, 0);
      if (stroke) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 26; x.strokeText(word, 0, 0); }
      else { x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText(word, 0, 0); }
      L.t.needsUpdate = true;
    }
  }
  function drawHead(D, st, s, value, colorHex) {
    const done = s.ready || s.step > D.idx, now = !s.ready && s.step === D.idx, col = done ? '#52ff9a' : now ? '#ffac45' : '#3d7890';
    D.head.draw([done, now, value, colorHex].join('|'), (x, W, H) => {
      frame(x, W, H, col, done ? 'rgba(10,50,30,.5)' : now ? 'rgba(70,40,6,.5)' : 'rgba(8,30,42,.45)', 16, 4);
      x.textBaseline = 'middle'; x.fillStyle = col; x.font = '800 44px ' + MONO; x.fillText('0' + (D.idx + 1), 20, H / 2 + 2);
      x.fillStyle = '#e6fbff'; x.font = '700 32px ' + SANS; x.fillText(D.zh, 86, 34); x.fillStyle = col; x.font = '600 20px ' + MONO; x.fillText(D.en, 86, 72);
      x.textAlign = 'right'; x.fillStyle = done ? '#b9ffd6' : '#fff'; x.font = '700 32px ' + SANS; let v = String(value || '—'); while (v.length > 1 && x.measureText(v).width > 300) v = v.slice(0, -1);
      x.fillText(v, W - (colorHex ? 70 : 22), 36); x.fillStyle = col; x.font = '600 20px ' + MONO; x.fillText(done ? '已锁定 LOCKED ✓' : now ? '选择中 · 滑动 / 点选' : '等待 WAIT', W - 22, 74);
      if (colorHex) { x.fillStyle = colorHex; x.fillRect(W - 58, 18, 36, 36); }
      x.textAlign = 'left';
    });
  }
  function drawGate(G, i, st, s, value) {
    const done = i < 3 ? s.ready || s.step > i : false, now = i < 3 ? !s.ready && s.step === i : !!s.ready, busy = i === 3 && st.fab, col = busy ? '#52ff9a' : done ? '#52ff9a' : now ? '#ffac45' : '#3d7890';
    G.m.draw([done, now, busy, value].join('|'), (x, W, H) => {
      frame(x, W, H, col, now ? 'rgba(70,40,6,.45)' : 'rgba(8,30,42,.4)', 18, 4);
      const cx = 62, cy = H / 2; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * 38, cy + Math.sin(a) * 38); } x.closePath(); x.strokeStyle = col; x.lineWidth = 5; x.stroke(); if (done || busy) { x.fillStyle = col; x.globalAlpha = 0.3; x.fill(); x.globalAlpha = 1; }
      x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 34px ' + MONO; x.fillText(done ? '✓' : G.names[0], cx, cy + 2); x.textAlign = 'left';
      x.fillStyle = '#e6fbff'; x.font = '700 36px ' + SANS; x.fillText(G.names[1], 124, 42); x.fillStyle = col; x.font = '600 22px ' + MONO; x.fillText(G.names[2], 124, 90);
      x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '700 34px ' + SANS; let v = String(value || '—'); while (v.length > 1 && x.measureText(v).width > 330) v = v.slice(0, -1); x.fillText(v, W - 24, 42);
      x.fillStyle = col; x.font = '600 22px ' + MONO; x.fillText(busy ? 'RUNNING' : done ? 'LOCKED' : now ? (i === 3 ? 'READY ▸ 点此制作' : 'OPEN ▸ 点此锁定') : 'WAIT', W - 24, 90); x.textAlign = 'left';
    });
  }
  function redraw(st, s, p) {
    const face = FONT_FACES.find(f => f.id === s.font) || FONT_FACES[0], mats = materialsFor(st.mode), mat = mats.find(m => m.id === s.material) || mats[0];
    const colorHex = s.color || (s.step >= 2 ? st.colorHex : '') || '', pc = Math.round(p * 100), craft = (CRAFT_ZH[st.mode] || '') + ' ' + String(st.mode || '').toUpperCase();
    const wordKey = [st.word, face.id].join('|'); if (wordKey !== redraw.word) { redraw.word = wordKey; drawWord(st, face); }
    layers[1].face.material.color.setHex(mat.color); layers[3].face.material.color.set(colorHex || '#42d7ff');
    const vals = [st.materialZh || mat.zh, st.fontZh || face.zh, colorHex ? colorHex.toUpperCase() : ''];
    decks.forEach((D, i) => drawHead(D, st, s, vals[i], i === 2 ? colorHex : ''));
    gates.forEach((G, i) => drawGate(G, i, st, s, i < 3 ? vals[i] : st.fab ? pc + '%' : s.ready ? '就绪' : ''));
    const tagVals = ['投影基板', vals[0], vals[1], vals[2] || '未选', craft];
    layers.forEach((L, i) => L.tag.draw(tagVals[i], (x, W, H) => { const c = i === 4 ? '#ffac45' : '#42d7ff'; frame(x, W, H, c, 'rgba(8,30,42,.6)', 12, 3); x.textBaseline = 'middle'; x.fillStyle = c; x.font = '700 24px ' + MONO; x.fillText('L' + (i + 1) + ' ' + L.names[0], 14, H / 2 + 1); x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '700 26px ' + SANS; let v = String(tagVals[i]); while (v.length > 1 && x.measureText(v).width > 190) v = v.slice(0, -1); x.fillText(v, W - 14, H / 2 + 1); x.textAlign = 'left'; }));
    pct.draw([pc, st.fab, s.ready].join('|'), (x, W, H) => { x.textBaseline = 'middle'; x.fillStyle = st.fab ? '#52ff9a' : '#42d7ff'; x.font = '700 30px ' + MONO; x.fillText('PROGRESS ' + ('00' + pc).slice(-3) + '%', 4, H / 2); x.textAlign = 'right'; x.fillStyle = '#9fdcec'; x.font = '600 26px ' + SANS; x.fillText(pc === 100 && !st.fab && !s.ready ? '已完成' : st.fab ? '制作中' : s.ready ? '可以制作' : '第 ' + ((s.step || 0) + 1) + ' / 4 步', W - 4, H / 2); x.textAlign = 'left'; });
    const kit = KITS[st.mode] || [];
    tools.forEach((T, i) => T.m.draw([kit[i], state.tool === i].join('|'), (x, W, H) => { const on = state.tool === i, c = on ? '#ffac45' : '#42d7ff'; frame(x, W, H, c, on ? 'rgba(70,40,6,.5)' : 'rgba(8,30,42,.4)', 16, 4); x.textBaseline = 'middle'; x.fillStyle = c; x.font = '700 26px ' + MONO; x.fillText('T' + (i + 1) + (on ? ' ● ARMED' : ' ○ TOOL'), 18, 36); x.fillStyle = '#fff'; x.font = '800 40px ' + MONO; x.fillText(String(kit[i] || '—').toUpperCase(), 18, 88); }));
    procKey.draw(st.mode, (x, W, H) => { frame(x, W, H, '#42d7ff', 'rgba(8,30,42,.5)', 20, 4); x.textBaseline = 'middle'; x.fillStyle = '#42d7ff'; x.font = '700 26px ' + MONO; x.fillText('PROCESS 工艺 ▸', 22, 40); x.fillStyle = '#fff'; x.font = '800 62px ' + SANS; x.fillText(craft, 22, 112); });
    const fabKey = st.fab ? 'run' + pc : s.ready ? 'ready' : 'wait' + s.step;
    fab.face.draw(fabKey, (x, W, H) => { const c = st.fab || s.ready ? '#52ff9a' : '#3d7890'; frame(x, W, H, c, s.ready ? 'rgba(10,60,34,.6)' : 'rgba(8,30,42,.45)', 26, 6); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s.ready || st.fab ? '#eafff2' : '#7fa9b8'; x.font = '800 84px ' + SANS; x.fillText(st.fab ? pc + '%' : '制作', W / 2, 88); x.fillStyle = c; x.font = '700 30px ' + MONO; x.fillText(st.fab ? 'FABRICATING…' : s.ready ? 'FABRICATE ▸ READY' : 'FABRICATE · 先完成 0' + ((s.step || 0) + 1), W / 2, 170); x.textAlign = 'left'; });
    const hint = doneT < 3 ? 'ITEM COMPLETE · 已制成并收入库存' : st.fab ? '制作中 · 字母正在核心里成形' : s.ready ? '三步已锁定 · 按下前方「制作」' : ['01 材质 · 在左侧滑动或点选样片，再按「锁定」', '02 字体 · 滑动或点选字样，再按「锁定」', '03 颜色 · 滑动或点选色球，再按「锁定」'][s.step || 0];
    slate.draw([st.word, craft, hint].join('|'), (x, W, H) => {
      frame(x, W, H, '#42d7ff', 'rgba(4,18,26,.6)', 26, 4); x.textBaseline = 'middle';
      x.fillStyle = '#7fe3ff'; x.font = '700 28px ' + MONO; x.fillText('MINEST · HOLO FABRICATION CORE', 36, 46); x.textAlign = 'right'; x.fillStyle = '#ffac45'; x.fillText(craft, W - 36, 46); x.textAlign = 'left';
      x.fillStyle = '#fff'; x.font = '800 120px ' + SANS; let w = String(st.word || 'ITEM'); while (w.length > 1 && x.measureText(w).width > W - 72) w = w.slice(0, -1); x.fillText(w, 36, 158);
      x.fillStyle = doneT < 3 ? '#52ff9a' : '#ffd9a0'; x.font = '600 30px ' + SANS; x.fillText(hint, 36, 268);
    });
  }

  /* ───────── frame ───────── */
  const boot = d => { const k = clamp((bootT - d) / 0.55, 0, 1); return reduce ? 1 : 1 - Math.pow(1 - k, 3); };
  const _v = new THREE.Vector3();
  function update(dt, time) {
    if (!state.active) return;
    const st = read(), s = st.setup || {}, step = s.ready ? 3 : s.step || 0, motion = reduce ? 0 : 1, portrait = typeof innerWidth !== 'undefined' && innerWidth < innerHeight;
    bootT += dt; doneT += dt; state.selectedCraft = st.mode || state.selectedCraft;
    let p = clamp(st.progress || 0, 0, 1);

    // what changed since the last frame
    if (st.mode !== lastMode) { setOptions(decks[0], materialTiles(st.mode)); if (lastMode !== null) fire(0x9fefff); lastMode = st.mode; lastStep = step; state.tool = 0; }
    if (step !== lastStep) {
      if (step > lastStep && lastStep >= 0 && lastStep < 3) { const D = decks[lastStep]; pk.from.copy(D.g.position).add(leftG.position); pk.t = 0; fire(step === 3 ? GR : 0xffc47a); }
      lastStep = step;
    }
    // the page forms the real piece in the core: the layered Item steps aside until the next Item is started
    const choice = [st.mode, s.step, s.material, s.font, st.colorHex, st.word].join('|');
    if (st.fab) hideItem = made = true; else if (lastFab) shown = choice; else if (hideItem && choice !== shown) hideItem = false;
    hideK += ((hideItem ? 1 : 0) - hideK) * ease(dt * 6); liftK += ((made ? 1 : 0) - liftK) * ease(dt * 6);   // the finished piece keeps the centre; the next Item is laid out above it
    if (!!st.fab !== lastFab) { lastFab = !!st.fab; if (st.fab) { fire(GR); setExplode(0); } else { doneT = 0; fire(0xffffff); } }
    if (!st.fab && doneT < 1.4) p = 1;                                              // hold the full meter while the Item is filed
    const openDeck = decks[Math.min(2, step)]; if (lock.parent !== openDeck.g) openDeck.g.add(lock);
    redraw(st, s, p);

    // layout: side columns swing in above the core on a tall screen
    leftG.position.lerp(_v.set(portrait ? 1.42 : 0, portrait ? 1.95 : 0, portrait ? -0.5 : 0), ease(dt * 6)); rightG.position.lerp(_v.set(portrait ? -1.3 : 0, portrait ? 1.75 : 0, portrait ? -0.5 : 0), ease(dt * 6));
    slate.position.y += ((portrait ? 6.05 : 3.22) - slate.position.y) * ease(dt * 6);

    // decks
    decks.forEach((D, i) => {
      const now = !s.ready && !st.fab && step === i, done = s.ready || step > i, b = boot(0.15 + i * 0.12), sel = indexOf(D.kind, st);
      D.on += ((now ? 1 : 0) - D.on) * ease(dt * 8);
      D.g.scale.setScalar(b * (0.9 + 0.1 * D.on)); D.g.position.set(-2.5 + D.on * 0.2, D.y0, 0.1 + D.on * 0.3); D.g.rotation.y = 0.34 + D.on * 0.06;
      const dim = now ? 1 : done ? 0.55 : 0.3;
      D.head.material.opacity = 0.35 + 0.6 * (now ? 1 : done ? 0.75 : 0.3); D.rail.material.opacity = 0.5 * dim;
      D.tiles.forEach((t, k) => { const on = k === sel ? 1 : 0; t.lift += (on - t.lift) * ease(dt * 12); t.m.position.z = t.lift * 0.09; t.m.position.y = t.lift * 0.02; t.m.scale.setScalar(1 + t.lift * 0.14); t.m.material.opacity = dim * (0.42 + 0.58 * t.lift); });
      const tx = sel >= 0 && D.tiles[sel] ? D.tiles[sel].x : 0; D.selX += (tx - D.selX) * ease(dt * 14); D.cursor.position.x = D.selX; D.cursor.visible = sel >= 0;
      D.cursor.material.opacity = dim * (0.75 + 0.25 * Math.sin(time * 5) * motion * D.on); D.cursor.material.color.setHex(done ? GR : now ? 0xffffff : CY);
    });
    lock.visible = !s.ready && !st.fab; lock.plate.material.opacity = 0.75 + 0.25 * Math.sin(time * 4.2) * motion; lock.scale.setScalar(1 + state.pulse * 0.08);

    // status, progress, tools
    statusG.scale.setScalar(boot(0.3));
    gates.forEach((G, i) => { const now = i < 3 ? !s.ready && step === i : !!s.ready; G.on += ((now ? 1 : 0) - G.on) * ease(dt * 8); G.m.position.x = -G.on * 0.08; G.m.position.z = G.on * 0.1; G.m.material.opacity = now ? 0.85 + 0.15 * Math.sin(time * 4.2) * motion : (i < step || st.fab) ? 0.7 : 0.35; });
    const lit = p * bars.length; bars.forEach((b, i) => { const on = i < Math.round(lit); b.material.opacity += ((on ? 0.95 : 0.12) - b.material.opacity) * ease(dt * 10); b.material.color.setHex(st.fab || s.ready ? GR : i >= 12 ? AM : CY); b.scale.y = on ? 1 : 0.5; });
    const litS = p * SEG; segs.forEach((m, i) => { const on = i < Math.round(litS); m.material.opacity += ((on ? 0.95 : 0.1) - m.material.opacity) * ease(dt * 10); m.material.color.setHex(st.fab || s.ready ? GR : CY); });
    tools.forEach((T, i) => { const on = state.tool === i || (st.fab && Math.floor(time * 3) % 4 === i) ? 1 : 0; T.on += (on - T.on) * ease(dt * 10); T.m.position.z = T.on * 0.08; T.m.material.opacity = 0.5 + 0.45 * T.on; });
    emitters.forEach((E, i) => { const on = tools[i].on; E.beam.material.opacity = on * (0.55 + 0.35 * Math.sin(time * 18 + i) * motion); E.head.material.opacity = 0.3 + 0.7 * on; E.g.scale.setScalar(boot(0.5) * (1 + on * 0.25)); });

    // front desk
    desk.scale.setScalar(boot(0.45)); desk.position.set(0, portrait ? 0.86 : 0.96, portrait ? 1.75 : 1.5);
    const armed = s.ready && !st.fab; fab.scale.setScalar(1 + (armed ? 0.035 * Math.sin(time * 4.2) * motion : 0) + state.pulse * 0.05);
    fab.halo.material.opacity = armed ? 0.55 + 0.4 * Math.sin(time * 4.2) * motion : st.fab ? 0.9 : 0.12; fab.halo.scale.setScalar(armed ? 1.03 + 0.03 * Math.sin(time * 4.2) * motion : 1);
    state.explodeA += ((state.explodeT || 0) - state.explodeA) * ease(dt * 7); const E = state.explodeA;
    rail.knob.position.x = -RAIL_W / 2 + E * RAIL_W; rail.knob.rotation.z = time * 1.2 * motion; rail.fill.scale.x = Math.max(0.001, E * RAIL_W); rail.fill.position.x = -RAIL_W / 2 + E * RAIL_W / 2;

    // the Item
    if (!spin.held) { spin.yaw += spin.vel * dt; spin.vel *= Math.exp(-dt * 1.6); if (Math.abs(spin.vel) < 0.15) spin.yaw += (Math.round(spin.yaw / TAU) * TAU - spin.yaw) * ease(dt * 2.2); }
    const fabA = st.fab ? 1 : 0; update.fab = (update.fab || 0) + (fabA - (update.fab || 0)) * ease(dt * 5); const F = update.fab;
    item.rotation.y = spin.yaw + E * -0.72 + Math.sin(time * 0.5) * 0.12 * motion * (1 - E); item.rotation.x = E * 0.1;
    item.visible = hideK < 0.97; item.scale.setScalar(Math.max(0.001, boot(0.05) * (1 + state.pulse * 0.06) * (1 - hideK) * (1 - liftK * 0.2))); item.position.y = liftK * 0.62 - hideK * 0.5; itemHit.position.y = item.position.y;
    layers.forEach((L, i) => {
      L.g.position.z = (i - 2) * (0.012 + E * 0.4) + Math.sin(time * 1.1 + i) * 0.012 * E * motion;
      const k = (1 - hideK) * (i === 3 && !(s.color || step >= 2) ? 0.25 : 1) * (i === 2 && step < 1 ? 0.75 : 1);
      for (const m of L.mats) m.opacity = m.userData.base * k;
      L.tag.material.opacity = E * 0.95; L.lead.material.opacity = E * 0.8; L.tag.visible = E > 0.02;
      if (L.bolts) for (const b of L.bolts) { b.position.x = b.userData.dir[0] * (IW * 0.5 + E * 0.16); b.position.y = b.userData.dir[1] * (IH * 0.53 + E * 0.12); b.rotation.z = time * 2 * motion; }
    });
    const speed = 1 + F * 5 + state.pulse * 2;
    rings.forEach(R => { R.spin.rotation.z += dt * R.w * 2.2 * speed * motion; }); shell.rotation.y += dt * 0.05 * speed * motion; shell.material.opacity = 0.05 + F * 0.1;
    scan.position.y = Math.sin(time * (0.9 + F * 3)) * 0.78 * (motion || 0); bands.forEach(b => { b.material.map.offset.x += dt * b.userData.speed * speed * motion; });
    sparks.rotation.y -= dt * 0.07 * speed * motion; sparks.material.opacity = 0.45 + F * 0.4;
    dial.rotation.z += dt * 0.03 * motion; dial2.rotation.z -= dt * 0.05 * speed * motion; cone.material.opacity = 0.025 + 0.01 * Math.sin(time * 2) * motion + F * 0.05;
    state.pulse = Math.max(0, state.pulse - dt * 2.5);
    shockT += dt; const sk = shockT / 0.9; shock.visible = sk < 1 && !reduce; if (shock.visible) { shock.scale.setScalar(0.3 + sk * 2.6); shock.material.opacity = (1 - sk) * 0.8; shock.material.color.setHex(shockCol); }
    pk.t += dt / 0.5; const pv = pk.t < 1 && !reduce; packet.visible = packetLine.visible = pv;
    if (pv) { const e = 1 - Math.pow(1 - pk.t, 2); packet.position.lerpVectors(pk.from, pk.to, e); packet.rotation.y = time * 9; packet.material.opacity = 1; packetLine.geometry.setFromPoints([pk.from, packet.position]); packetLine.material.opacity = 0.7 * (1 - pk.t); }

    // the process dial: the chosen craft comes to the front; a thrown ring coasts, then the nearest key is taken
    const sel = Math.max(0, HOLO_CRAFTS.indexOf(st.mode)), home = -craftKeys[sel].a;
    if (!ringS.held) {
      if (Math.abs(ringS.vel) > 0.4) { ringS.rot += ringS.vel * dt; ringS.vel *= Math.exp(-dt * 2.4); }
      else {
        if (ringS.settle) { ringS.settle = false; ringS.vel = 0; const i = ((Math.round(-ringS.rot / TAU * N) % N) + N) % N; if (HOLO_CRAFTS[i] !== st.mode && onCraft) onCraft(HOLO_CRAFTS[i]); }
        let d = (home - ringS.rot) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ringS.rot += d * ease(dt * 6);
      }
    }
    ring.scale.setScalar(0.6 + 0.4 * boot(0));
    // every key stays readable: the ring is folded onto the front half, and a key crossing the back seam fades as it swaps sides
    // on a narrow screen fourteen keys are too small to tap: five large ones show, the rest come round with a swipe
    const fold = portrait ? 1.15 : FOLD, big = portrait ? 1.5 : 1; ringS.fold = fold;
    craftKeys.forEach((k, i) => {
      let th = (k.a + ringS.rot) % TAU; if (th > Math.PI) th -= TAU; if (th < -Math.PI) th += TAU;
      const ph = th * fold + 0.07 * Math.tanh(th / 0.2), seam = portrait ? clamp((1.12 - Math.abs(th)) / 0.2, 0, 1) : clamp((Math.PI - Math.abs(th)) / 0.25, 0, 1);
      k.g.position.x = Math.sin(ph) * RING_R; k.g.position.z = Math.cos(ph) * RING_R; k.g.rotation.y = ph * 0.55;
      const on = i === sel ? 1 : 0; k.on += (on - k.on) * ease(dt * 9); k.g.position.y = k.on * 0.16; k.g.scale.setScalar(Math.max(0.001, (0.84 + k.on * 0.41) * seam * big)); k.g.visible = seam > 0.02; k.p.material.opacity = (0.55 + 0.45 * k.on) * seam;
    });
    floor.scale.setScalar(0.5 + 0.5 * boot(0)); slate.scale.setScalar(boot(0.25));
  }

  return { root, pickables, state, select,
    setActive(v) { v = !!v; if (v && !state.active) bootT = 0; state.active = v; root.visible = v; },
    setExplode, goTo, update };
}
