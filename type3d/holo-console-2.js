/* Type Workshop 2.0 — pure digital Holo Workbench, the third complete workspace.
   Everything on it is light, and every step is something the hand does to an object, never a key that is pressed:
     left    three bays of objects — 01 material crystals, 02 type specimens, 03 colour orbs. Take one off its bay
             (the Item shows it at once), carry it to the core and let go inside the docking ring, or throw it
             at the core: it is drawn in, breaks into light and is written into the Item. That locks the step.
     centre  the Item as a layered assembly (chassis · material · type · colour · frame). Drag it sideways to
             turn it, pull it up or down (or use the EXPLODE rail) to take it apart into a labelled exploded view.
     right   the status gates 01–04, the progress meter, the craft's four tools.
     front   the process key, the reactor (hold it: the rig spins up and charges, a full ring ignites the
             fabrication, letting go early winds it down), the explode rail.
     floor   the process dial: the fourteen crafts on a ring. Tap a key, or drag the ring and let go.
   It follows the Holo Console MK II (holo-lab-2): gimbal rings, a geodesic shell, a scan plane, lettered bands,
   a shock ring on every commit, inertia on what is thrown.
   The page owns the production state. This file reads it through getState() and asks for changes through
   onAction(id) (material | font | color | confirm | fabricate) and onCraft(id); explode is the console's own view.
   ctx.camera and ctx.dom (the canvas) let objects be carried under the pointer; without them a tap injects. */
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

/* what each tool does to the Item, and the gesture that does it: sweep (drag across the word), strike (tap it),
   turn (circle around it), hold (press and keep pressing). A craft's process is its four tools, in order. */
const ACT = { torch: ['sweep', '火焰加热'], tubes: ['sweep', '弯出管形'], pliers: ['turn', '钳口定型'], bulb: ['hold', '充气点亮'], spool: ['turn', '上丝'], nozzle: ['sweep', '逐层挤出'], spatula: ['sweep', '铲平修边'], calipers: ['turn', '卡尺校准'],
  mallet: ['strike', '木槌敲击'], chisel: ['strike', '凿刻'], gouge: ['sweep', '圆凿挖槽'], saw: ['sweep', '锯切'], screwdriver: ['turn', '拧紧'], coil: ['turn', '绕线'], mould: ['hold', '合模'], ladle: ['hold', '浇注'], bottle: ['hold', '滴色'],
  blocks: ['strike', '码放积木'], ruler: ['sweep', '量齐'], brush: ['sweep', '刷扫'], trowel: ['sweep', '抹浆'], bricks: ['strike', '砌砖'], level: ['hold', '找平'], hammer: ['strike', '锤击'], pick: ['strike', '冰镐开坯'], tongs: ['hold', '夹持'],
  point: ['strike', '尖凿点刻'], stylus: ['sweep', '刻写'], leaf: ['hold', '贴金箔'], can: ['hold', '浇水'], shears: ['sweep', '修剪'], pot: ['hold', '入盆'], knife: ['sweep', '裁切'], cards: ['strike', '叠放卡纸'], pipe: ['hold', '吹制'],
  sphere: ['turn', '滚圆'], block: ['hold', '固定坯料'], cloth: ['sweep', '擦亮'], wheel: ['turn', '砂轮抛光'] };
export const HOLO_GESTURES = { sweep: '在字上来回拖过', strike: '连续点击敲打', turn: '绕着它画圈转动', hold: '按住不放' };
export function processFor(mode) { return (KITS[mode] || []).map(tool => ({ tool, kind: (ACT[tool] || ['hold'])[0], zh: (ACT[tool] || [0, tool])[1] })); }

export function installHoloConsole(ctx) {
  const { THREE, scene, reduce, getState, onAction, onCraft, at, camera, dom } = ctx;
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
    R.mats = []; R.spin.traverse(o => { if (o.material) R.mats.push(o.material); });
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
  // what an injected object breaks into
  const BN = 150, bPos = new Float32Array(BN * 3), bVel = new Float32Array(BN * 3); let burstT = 9;
  const burstP = add(core, new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(bPos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  function burst(color) {
    burstT = 0; burstP.material.color.set(color);
    for (let j = 0; j < BN; j++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), sp = 1.2 + Math.random() * 3.4; bPos.set([0, item.position.y, 0.3], j * 3); bVel.set([Math.cos(a) * r * sp, u * sp * 0.6, Math.sin(a) * r * sp], j * 3); }
  }
  // the docking ring that opens in front of the Item while an object is in the hand
  const well = add(core, new THREE.Group(), 0, 0, 0.62); well.mat = glow(AM, 0); well.ring = add(well, new THREE.Group());
  well.ring.add(arcs(0.92, 0.022, [[0.02, 0.21], [0.27, 0.21], [0.52, 0.21], [0.77, 0.21]], well.mat)); well.ring.add(arcs(1.02, 0.006, [[0, 1]], well.mat)); well.ring.add(ticks(0.8, 48, 0.03, 4, well.line = lineMat(AM, 0)));
  well.label = plate(1.5, 0.125, 1080, 90, 0); add(well, well.label, 0, -0.6, 0); well.segs = [];
  for (let i = 0; i < 48; i++) well.segs.push(add(well, new THREE.Mesh(new THREE.RingGeometry(1.08, 1.15, 3, 1, Math.PI / 2 - (i + 0.86) / 48 * TAU, 0.72 / 48 * TAU), glow(AM, 0))));      // the work gauge of a process step
  const tether = add(core, new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineMat(0xffffff, 0)));      // the pull between the object in the hand and the core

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
  const keep = (t, m) => { m.userData.base = m.opacity; t.mats.push(m); return m; };
  const GEO = [() => new THREE.OctahedronGeometry(0.125, 0), () => new THREE.IcosahedronGeometry(0.115, 0), () => new THREE.CylinderGeometry(0.1, 0.1, 0.17, 6), () => new THREE.DodecahedronGeometry(0.115, 0), () => new THREE.TetrahedronGeometry(0.15, 0)];
  function crystal(t, color, i) {
    const g = new THREE.Group(), geo = GEO[i % GEO.length]();
    g.add(new THREE.Mesh(geo, keep(t, glow(color, 0.5)))); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), keep(t, lineMat(0xeafcff, 0.95)))); g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), keep(t, glow(0xffffff, 0.85))));
    g.userData.spin = 0.5 + (i % 3) * 0.2; return g;
  }
  function orb(t, c) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), keep(t, glow(c, 0.9)))); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), keep(t, glow(c, 0.16))));
    for (const [rx, rz] of [[1.2, 0], [0.4, 1.1]]) { const r = new THREE.Mesh(new THREE.RingGeometry(0.128, 0.136, 40), keep(t, glow(c, 0.85))); r.rotation.set(rx, 0, rz); g.add(r); }
    g.userData.spin = 1.1; return g;
  }
  function setOptions(D, list) {      // list: [{ color, draw(x, W, H), body(t) }] — body is the object the hand takes
    for (const t of D.tiles) { unpick(t.hit); D.row.remove(t.g); t.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    D.tiles = []; D.n = list.length; const pitch = D.pitch = DECK_W / D.n, tw = Math.min(0.36, pitch * 0.94);
    list.forEach((o, i) => {
      const g = add(D.row, new THREE.Group(), -DECK_W / 2 + pitch * (i + 0.5), 0, 0), m = plate(tw, 0.38, 180, 190, 0.5); g.add(m);
      m.draw('o', (x, W, H) => o.draw(x, W, H));
      const t = { g, m, i, lift: 0, hov: 0, carry: 0, inj: -1, s: 1, color: o.color || CY, mats: [], body: null, home: new THREE.Vector3(g.position.x, 0, 0), to: new THREE.Vector3() };
      if (o.body) t.body = add(g, o.body(t, i), 0, 0.06, 0.03); else add(g, outline(tw, 0.28, keep(t, lineMat(ICE, 0.5)), 0.03), 0, 0.05, -0.05);
      t.hit = hit(g, pitch, 0.42, 0.16, { type: 'opt', kind: D.kind, i });
      D.tiles.push(t);
    });
    D.cursor.scale.x = tw / 0.3 * 1.08;
  }
  const tileName = (x, W, H, text, color = '#d9f6ff') => { x.fillStyle = color; x.font = '600 25px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = String(text); while (s.length > 1 && x.measureText(s).width > W - 8) s = s.slice(0, -1); x.fillText(s, W / 2, H - 26); };
  function materialTiles(mode) { return materialsFor(mode).map(m => ({ color: m.color, body: (t, i) => crystal(t, m.color, i), draw(x, W, H) { tileName(x, W, H, m.zh); } })); }
  function fontTiles() {
    return FONT_FACES.map(f => ({ color: ICE, draw(x, W, H) {
      frame(x, W, 132, '#42d7ff', 'rgba(8,30,42,.5)', 12, 3);
      x.save(); x.translate(W / 2, 70); x.transform(f.sx, 0, f.slant * -2.2, 1, 0, 0); x.fillStyle = '#fff'; x.font = '800 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Aa', 0, 0); x.restore();
      tileName(x, W, H, f.zh);
    } }));
  }
  function colorTiles() {
    return HOLO_PALETTE.map(c => ({ color: c, body: t => orb(t, c), draw(x, W, H) { x.fillStyle = c; x.font = '600 20px ' + MONO; x.textAlign = 'center'; x.fillText(c.slice(1).toUpperCase(), W / 2, H - 12);
    } }));
  }
  setOptions(decks[1], fontTiles()); setOptions(decks[2], colorTiles());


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
  const fab = add(desk, new THREE.Group()); fab.face = plate(0.62, 0.62, 480, 480, 0.95); fab.add(fab.face); hit(fab, 0.86, 0.86, 0.12, { type: 'action', id: 'fabricate' });      // the reactor: held, not pressed
  fab.halo = add(fab, new THREE.Mesh(new THREE.RingGeometry(0.335, 0.345, 64), glow(GR, 0.5)), 0, 0, 0.004); const CH = 40; fab.segs = [];
  for (let i = 0; i < CH; i++) fab.segs.push(add(fab, new THREE.Mesh(new THREE.RingGeometry(0.37, 0.42, 3, 1, Math.PI / 2 - (i + 0.86) / CH * TAU, 0.72 / CH * TAU), glow(AM, 0.1)), 0, 0, 0.006));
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
  const ringS = state.ring = { rot: 0, vel: 0, held: false };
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

  // the panels keep facing the eye while the core is walked around
  const hud = add(root, new THREE.Group()); for (const o of [slate, leftG, rightG, desk, ring]) hud.add(o);
  /* ───────── the craft's own process: its four tools, each worked on the Item by hand ───────── */
  const proc = state.process = { i: 0, k: 0, sig: '' }; let act = 0, zoomT = 1, zoomK = 1;
  const procActive = () => { const st = read(), s = st.setup || {}; return !!s.ready && !st.fab && proc.i < processFor(st.mode).length; };
  const procKind = () => (processFor(read().mode)[proc.i] || {}).kind;
  // the tool in the hand: a reticle that rides the pointer over the Item and names what it does
  const tip = add(scene, new THREE.Group()); tip.visible = false; tip.mat = glow(AM, 0.95); tip.k = 0;
  tip.ring = add(tip, new THREE.Mesh(new THREE.RingGeometry(0.085, 0.1, 40), tip.mat)); tip.jaw = add(tip, new THREE.Group());
  for (let i = 0; i < 4; i++) { const m = add(tip.jaw, new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.06), tip.mat), Math.cos(i * TAU / 4) * 0.14, Math.sin(i * TAU / 4) * 0.14, 0); m.rotation.z = i * TAU / 4 + Math.PI / 2; }
  add(tip, new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), tip.mat)); tip.label = plate(0.62, 0.11, 620, 110, 0.95); add(tip, tip.label, 0.48, 0.16, 0);
  let mx = 0, my = 0, lastNow = 0;
  function procAdd(d, strike) { proc.k = Math.min(1, proc.k + d); act = 1; if (strike) { burst(AM); state.pulse = 0.7; } }
  /* ───────── the hand: take, carry, throw, hold ───────── */
  let ptr = null, gesture = null, carry = null, injecting = null, hov = null, nudge = 0, charge = 0, curCss = ''; const spin = { yaw: 0, vel: 0 }, fx = { kind: '', t: 9 };
  const unitPx = () => (innerWidth < innerHeight ? innerHeight / 12.3 : innerHeight / 5.9);      // css px per metre at the console
  const rc = new THREE.Raycaster(), ndc = new THREE.Vector2(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _col = new THREE.Color();
  const cursor = c => { if (dom && c !== curCss) { curCss = c; dom.style.cursor = c; } };
  function aim(x, y) { const r = dom.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); rc.setFromCamera(ndc, camera); return rc.ray; }
  /* where an object is let go: just in front of the Item (world), and that point on the screen */
  function coreAim() { core.getWorldPosition(_c); _c.y += item.position.y; if (camera) { camera.getWorldPosition(_p).sub(_c).normalize(); _c.addScaledVector(_p, 0.6); } return _c; }
  const toScreen = (v, r) => { v.project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; };
  /* the docking ring as it is drawn: its centre on the screen and its radius in css px */
  function coreScreen() { const r = dom.getBoundingClientRect(), c = toScreen(_p.copy(coreAim()), r), e = toScreen(_e.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(0.92 * root.scale.x).add(coreAim()), r); c.r = Math.hypot(e.x - c.x, e.y - c.y); return c; }
  const openFor = (D, st) => { const s = st.setup || {}; return !st.fab && !s.ready && (s.step || 0) === D.idx; };
  function inject(D, t) { if (injecting) return; injecting = t; t.inj = 0; t.D = D; }
  /* the object has reached the Item: it breaks up, the Item takes it, the step is locked */
  function land(D, t) { injecting = null; burst(t.color); fire(t.color); fx.kind = D.kind; fx.t = 0; if (onAction) onAction('confirm'); }
  function tap(u, live) {
    const st = read(), s = st.setup || {};
    if (u.type === 'opt') { const D = decks[STEP[u.kind]], ok = openFor(D, st); goTo(u.kind, u.i); if (ok && !live) inject(D, D.tiles[u.i]); else if (ok) nudge = 1; }     // a tap only shows it; it still has to be carried in
    else if (u.type === 'action') { if (u.id === 'fabricate' && live && s.ready && !st.fab) nudge = 1; else if (onAction) onAction(u.id); state.pulse = 1; }
    else if (u.type === 'status') { nudge = 1; state.pulse = 0.6; }
    else if (u.type === 'craft') { if (onCraft && u.id !== read().mode) onCraft(u.id); state.pulse = 1; }   // the craft already in hand keeps its setup
    else if (u.type === 'process') { if (onCraft) onCraft(HOLO_CRAFTS[(HOLO_CRAFTS.indexOf(st.mode) + 1) % N]); state.pulse = 1; }
    else if (u.type === 'item' && live && procActive()) { if (procKind() === 'strike') procAdd(0.22, true); else nudge = 1; }
    else if (u.type === 'explode' || u.type === 'item') setExplode(state.explode ? 0 : 1);
    else if (u.type === 'tool') { state.tool = state.tool === u.i ? -1 : u.i; state.pulse = 0.5; }
    return true;
  }
  function dragStart(G) {
    const u = G.u, st = read();
    if (u.type === 'opt') {
      const D = decks[STEP[u.kind]]; goTo(u.kind, u.i);
      if (!camera || !dom || injecting || !openFor(D, st)) { G.dead = true; return; }
      const t = D.tiles[u.i]; carry = { D, t, inWell: false }; t.g.getWorldPosition(t.to); G.dock = aim(G.x0, G.y0).origin.distanceTo(t.to);
      G.lx = G.x0; G.ly = G.y0; G.tm = performance.now(); G.vx = G.vy = 0; cursor('grabbing'); state.pulse = 0.5;
    }
    else if (u.type === 'craft') { ringS.held = true; ringS.vel = 0; G.rot0 = ringS.rot; }
    else if (u.type === 'explode') G.e0 = state.explodeT || 0;
    else if (u.type === 'item' && procActive()) { G.proc = procKind(); G.lx = G.x0; G.ly = G.y0; const cs = camera && dom ? coreScreen() : { x: G.x0, y: G.y0 + 1 }; G.cx = cs.x; G.cy = cs.y; }
    else if (u.type === 'item') { G.yaw0 = spin.yaw; G.e0 = state.explodeT || 0; spin.vel = 0; spin.held = true; }
    G.mode = st.mode;
  }
  function dragMove(G, e) {
    const u = G.u, dx = e.clientX - G.x0, dy = e.clientY - G.y0, k = unitPx(); if (G.dead) return;
    if (G.proc) {      // the tool is worked over the Item
      const mx = e.clientX - G.lx, my = e.clientY - G.ly;
      if (G.proc === 'sweep') procAdd(Math.abs(mx) / (k * IW * 2));
      else if (G.proc === 'turn') { let da = Math.atan2(e.clientY - G.cy, e.clientX - G.cx) - Math.atan2(G.ly - G.cy, G.lx - G.cx); if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; procAdd(Math.abs(da) / (TAU * 1.2)); spin.yaw += da * 0.5; }
      else if (G.proc === 'strike') procAdd(Math.hypot(mx, my) / (k * 8));
      G.lx = e.clientX; G.ly = e.clientY; return;
    }
    if (u.type === 'opt' && carry) {
      const now = performance.now(), dtm = Math.max(1, now - G.tm) / 1000; G.vx += ((e.clientX - G.lx) / dtm - G.vx) * 0.5; G.vy += ((e.clientY - G.ly) / dtm - G.vy) * 0.5; G.lx = e.clientX; G.ly = e.clientY; G.tm = now;
      const ray = aim(e.clientX, e.clientY), c = coreAim(), cs = coreScreen(), d = Math.hypot(e.clientX - cs.x, e.clientY - cs.y), wp = cs.r;
      const w = clamp(1 - (d - wp) / (wp * 2.2), 0, 1), far = ray.origin.distanceTo(c); carry.inWell = d < wp;
      carry.t.to.copy(ray.origin).addScaledVector(ray.direction, G.dock + (far - G.dock) * w * w * (3 - 2 * w)); if (carry.inWell) carry.t.to.lerp(c, 0.45);     // the core pulls on it
    }
    else if (u.type === 'craft') { const r = G.rot0 + dx / (k * RING_R * (ringS.fold || FOLD)); ringS.vel = (r - ringS.rot) * 60; ringS.rot = r; }
    else if (u.type === 'explode') setExplode(G.e0 + dx / (k * RAIL_W));
    else if (u.type === 'item') {
      if (G.pull === undefined) G.pull = Math.abs(dy) > Math.abs(dx);
      if (G.pull) setExplode(G.e0 + Math.abs(dy) / (k * 0.7) * (G.e0 > 0.5 ? -1 : 1));     // pulled apart, or pushed back together
      else { const y = G.yaw0 + dx / (k * 0.9); spin.vel = (y - spin.yaw) * 60; spin.yaw = y; }
    }
  }
  function dragEnd(G) {
    const u = G.u;
    if (u.type === 'opt' && carry) {
      const cs = coreScreen(), tx = cs.x - G.lx, ty = cs.y - G.ly, sp = Math.hypot(G.vx, G.vy), fresh = performance.now() - G.tm < 90;
      const thrown = fresh && sp > 650 && G.vx * tx + G.vy * ty > 0 && Math.abs(G.vx * ty - G.vy * tx) / sp < cs.r;      // let go while moving: its path has to cross the ring
      if (carry.inWell || thrown) inject(carry.D, carry.t); else nudge = 1;
      carry = null; cursor('');
    }
    else if (u.type === 'craft') { ringS.held = false; ringS.vel = reduce ? 0 : clamp(ringS.vel, -2.6, 2.6); ringS.settle = true; }
    else if (u.type === 'item') { spin.held = false; spin.vel = reduce ? 0 : clamp(spin.vel, -8, 8); }
  }
  function select(obj) {
    const u = obj && obj.userData && obj.userData.holo; if (!u) return false;
    const live = ptr && performance.now() - ptr.t < 120;
    if (!live) return tap(u, false);              // called from code: the whole step at once
    gesture = { u, id: ptr.id, x0: ptr.x, y0: ptr.y, t0: ptr.t, moved: false, hold: u.type === 'action' && u.id === 'fabricate' };
    if (u.type === 'item' && procActive() && procKind() === 'hold') gesture.hold = gesture.procHold = true;
    return true;
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', e => { ptr = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; }, true);
    window.addEventListener('pointermove', e => {
      const G = gesture; mx = e.clientX; my = e.clientY;
      if (!G) {      // what the pointer is over answers before it is touched
        if (!state.active || !camera || !dom || e.pointerType === 'touch' || e.target !== dom) { if (hov) { hov = null; cursor(''); } return; }
        aim(e.clientX, e.clientY); const h = rc.intersectObjects(pickables, false)[0]; hov = h ? h.object.userData.holo : null; cursor(hov ? (hov.type === 'opt' || hov.type === 'item' || hov.type === 'craft' ? 'grab' : 'pointer') : '');
        return;
      }
      if (e.pointerId !== G.id || G.hold) return;
      if (!G.moved && Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 7) { G.moved = true; dragStart(G); }
      if (G.moved) dragMove(G, e);
    }, true);
    const end = e => {
      const G = gesture; if (!G || e.pointerId !== G.id) return; gesture = null;
      if (G.hold) { if (!G.fired && performance.now() - G.t0 < 260 && e.type === 'pointerup') tap(G.u, true); }
      else if (G.moved) dragEnd(G); else if (e.type === 'pointerup') tap(G.u, true);
    };
    window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
    window.addEventListener('dblclick', e => { if (state.active && hov && e.target === dom) e.stopPropagation(); }, true);      // quick strikes on a control are not the page's view reset
    // the wheel over the Item sizes the Item itself; anywhere else it is the page's zoom of the whole console
    window.addEventListener('wheel', e => { if (!state.active || !hov || hov.type !== 'item' || e.target !== dom) return; e.preventDefault(); e.stopPropagation(); zoomT = clamp(zoomT * Math.exp(-e.deltaY * 0.0015), 0.55, 2.4); }, { capture: true, passive: false });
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
      x.fillText(v, W - (colorHex ? 70 : 22), 36); x.fillStyle = col; x.font = '600 20px ' + MONO; x.fillText(done ? '已锁定 LOCKED ✓' : now ? '抓住 · 拖进核心' : '等待 WAIT', W - 22, 74);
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
      x.fillStyle = col; x.font = '600 22px ' + MONO; x.fillText(busy ? 'RUNNING' : done ? 'LOCKED' : now ? (i === 3 ? 'READY ▸ 按住蓄力' : 'OPEN ▸ 拖入核心') : 'WAIT', W - 24, 90); x.textAlign = 'left';
    });
  }
  function redraw(st, s, p) {
    const steps = processFor(st.mode), NP = steps.length, inProc = s.ready && !st.fab && proc.i < NP, procDone = s.ready && proc.i >= NP, ps = steps[proc.i];
    const face = FONT_FACES.find(f => f.id === s.font) || FONT_FACES[0], mats = materialsFor(st.mode), mat = mats.find(m => m.id === s.material) || mats[0];
    const colorHex = s.color || (s.step >= 2 ? st.colorHex : '') || '', pc = Math.round(p * 100), craft = (CRAFT_ZH[st.mode] || '') + ' ' + String(st.mode || '').toUpperCase();
    const wordKey = [st.word, face.id].join('|'); if (wordKey !== redraw.word) { redraw.word = wordKey; drawWord(st, face); }
    layers[1].face.material.color.setHex(mat.color); layers[3].face.material.color.set(colorHex || '#42d7ff');
    const vals = [st.materialZh || mat.zh, st.fontZh || face.zh, colorHex ? colorHex.toUpperCase() : ''];
    decks.forEach((D, i) => drawHead(D, st, s, vals[i], i === 2 ? colorHex : ''));
    gates.forEach((G, i) => drawGate(G, i, st, s, i < 3 ? vals[i] : st.fab ? pc + '%' : inProc ? '工艺 ' + proc.i + '/' + NP : s.ready ? '就绪' : ''));
    const tagVals = ['投影基板', vals[0], vals[1], vals[2] || '未选', craft];
    layers.forEach((L, i) => L.tag.draw(tagVals[i], (x, W, H) => { const c = i === 4 ? '#ffac45' : '#42d7ff'; frame(x, W, H, c, 'rgba(8,30,42,.6)', 12, 3); x.textBaseline = 'middle'; x.fillStyle = c; x.font = '700 24px ' + MONO; x.fillText('L' + (i + 1) + ' ' + L.names[0], 14, H / 2 + 1); x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '700 26px ' + SANS; let v = String(tagVals[i]); while (v.length > 1 && x.measureText(v).width > 190) v = v.slice(0, -1); x.fillText(v, W - 14, H / 2 + 1); x.textAlign = 'left'; }));
    pct.draw([pc, st.fab, s.ready, proc.i].join('|'), (x, W, H) => { x.textBaseline = 'middle'; x.fillStyle = st.fab ? '#52ff9a' : '#42d7ff'; x.font = '700 30px ' + MONO; x.fillText('PROGRESS ' + ('00' + pc).slice(-3) + '%', 4, H / 2); x.textAlign = 'right'; x.fillStyle = '#9fdcec'; x.font = '600 26px ' + SANS; x.fillText(pc === 100 && !st.fab && !s.ready ? '已完成' : st.fab ? '制作中' : procDone ? '可以制作' : '第 ' + ((s.ready ? 3 + proc.i : s.step || 0) + 1) + ' / ' + (4 + NP) + ' 步', W - 4, H / 2); x.textAlign = 'left'; });
    const kit = KITS[st.mode] || [];
    tools.forEach((T, i) => { const stp = steps[i] || { zh: '—', tool: '' }, done = s.ready && (i < proc.i || st.fab), on = inProc && i === proc.i; T.m.draw([kit[i], done, on, state.tool === i].join('|'), (x, W, H) => { const c = done ? '#52ff9a' : on || state.tool === i ? '#ffac45' : '#42d7ff'; frame(x, W, H, c, done ? 'rgba(10,60,34,.5)' : on ? 'rgba(70,40,6,.5)' : 'rgba(8,30,42,.4)', 16, 4); x.textBaseline = 'middle'; x.fillStyle = c; x.font = '700 24px ' + MONO; x.fillText('T' + (i + 1) + ' ' + String(stp.tool).toUpperCase() + (done ? ' ✓' : on ? ' ●' : ''), 18, 36); x.fillStyle = '#fff'; x.font = '800 40px ' + SANS; x.fillText(stp.zh, 18, 88); }); });
    procKey.draw(st.mode, (x, W, H) => { frame(x, W, H, '#42d7ff', 'rgba(8,30,42,.5)', 20, 4); x.textBaseline = 'middle'; x.fillStyle = '#42d7ff'; x.font = '700 26px ' + MONO; x.fillText('PROCESS 工艺 ▸', 22, 40); x.fillStyle = '#fff'; x.font = '800 62px ' + SANS; x.fillText(craft, 22, 112); });
    const wk = carry ? (carry.inWell ? 'in' : 'carry') : inProc ? 'p' + proc.i + '|' + Math.round(proc.k * 100) : 'idle'; well.label.draw(wk, (x, W, H) => { const c = wk === 'in' ? '#52ff9a' : '#ffac45'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.font = '700 44px ' + SANS; x.fillText(carry ? (wk === 'in' ? '松手 · 注入核心  RELEASE' : '拖进这个环里再松手  DOCK HERE') : ps ? 'T' + (proc.i + 1) + ' ' + ps.zh + ' · ' + HOLO_GESTURES[ps.kind] + ' · ' + Math.round(proc.k * 100) + '%' : '', W / 2, H / 2); x.textAlign = 'left'; });
    const fabKey = st.fab ? 'run' + pc : procDone ? 'ready' : 'wait' + s.step + '|' + proc.i;
    fab.face.draw(fabKey, (x, W, H) => { const c = st.fab || s.ready ? '#52ff9a' : '#3d7890'; x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 8, 0, TAU); x.fillStyle = s.ready ? 'rgba(10,60,34,.6)' : 'rgba(8,30,42,.45)'; x.fill(); x.strokeStyle = c; x.lineWidth = 6; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s.ready || st.fab ? '#eafff2' : '#7fa9b8'; x.font = '800 118px ' + SANS; x.fillText(st.fab ? pc + '%' : '制作', W / 2, H / 2 - 26); x.fillStyle = c; x.font = '700 30px ' + MONO; x.fillText(st.fab ? 'FABRICATING' : procDone ? '按住蓄力 · HOLD' : inProc ? '先完成工艺 ' + (proc.i + 1) + '/' + NP : '先完成 0' + ((s.step || 0) + 1), W / 2, H / 2 + 76); x.textAlign = 'left'; });
    const hint = doneT < 3 ? 'ITEM COMPLETE · 已制成并收入库存' : st.fab ? '制作中 · 字母正在核心里成形' : inProc ? '工艺 ' + (proc.i + 1) + '/' + NP + ' · ' + ps.zh + ' · 在作品上' + HOLO_GESTURES[ps.kind] : s.ready ? '工艺完成 · 按住前方反应堆蓄力，满格点火' : ['01 材质 · 抓起左侧一块晶体，拖进核心松手', '02 字体 · 抓起一张字样，拖进核心松手', '03 颜色 · 抓起一颗色球，拖进或甩进核心'][s.step || 0];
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
    const now = typeof performance !== 'undefined' ? performance.now() : 0, hdt = now && lastNow ? clamp((now - Math.max(lastNow, gesture ? gesture.t0 : 0)) / 1000, 0, 0.25) : dt; lastNow = now;      // a hold is timed by the clock, not by how fast frames arrive, and only from the moment it was pressed
    const steps = processFor(st.mode), NP = steps.length, sig = st.mode + '|' + st.word; if (!s.ready || sig !== proc.sig) { proc.i = 0; proc.k = 0; proc.sig = sig; }
    const inProc = !!s.ready && !st.fab && proc.i < NP, procDone = !!s.ready && proc.i >= NP; act = Math.max(0, act - dt * 3);
    if (inProc && gesture && gesture.procHold) procAdd(hdt / 1.3);
    if (inProc && proc.k >= 1) {      // a tool's work is done: the next one arms
      proc.i++; proc.k = 0; burst(GR); fire(proc.i >= NP ? GR : 0xffc47a); fx.kind = ['material', 'font', 'color'][proc.i % 3]; fx.t = 0;
      if (gesture) { gesture.dead = true; gesture.proc = null; gesture.procHold = false; gesture.fired = true; }
    }
    if (s.ready && !st.fab) state.tool = proc.i < NP ? proc.i : -1;
    const tipOn = inProc && camera && dom && !carry && ((hov && hov.type === 'item') || (gesture && gesture.u.type === 'item')); tip.k += ((tipOn ? 1 : 0) - tip.k) * ease(dt * 14); tip.visible = tip.k > 0.02;
    if (tip.visible) {
      const ps = steps[Math.min(proc.i, NP - 1)], ray = aim(mx, my), c = coreAim(); tip.position.copy(ray.origin).addScaledVector(ray.direction, Math.max(0.5, _e.copy(c).sub(ray.origin).dot(ray.direction))); tip.quaternion.copy(camera.quaternion);
      tip.scale.setScalar(root.scale.x * tip.k * (1.7 + 0.4 * act)); tip.jaw.rotation.z += dt * (1.5 + act * 9) * motion; tip.jaw.scale.setScalar(1 - 0.3 * (ps.kind === 'hold' ? proc.k : act)); tip.mat.color.setHex(act > 0.3 ? 0xffffff : AM);
      tip.label.draw(proc.i + ps.tool, (x, W, H) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(30,16,2,.75)'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd9a0'; x.font = '700 56px ' + SANS; x.fillText('T' + (proc.i + 1) + ' ' + ps.zh, W / 2, H / 2 + 2); x.textAlign = 'left'; });
    }
    if (!st.fab) p = s.ready ? 0.45 + 0.3 * Math.min(1, (proc.i + proc.k) / Math.max(1, NP)) : p * 0.6;
    if (camera) hud.rotation.y = Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z);

    // what changed since the last frame
    if (st.mode !== lastMode) { setOptions(decks[0], materialTiles(st.mode)); if (lastMode !== null) fire(0x9fefff); lastMode = st.mode; lastStep = step; state.tool = 0; }
    if (step !== lastStep) {
      if (step > lastStep && lastStep >= 0 && lastStep < 3) fire(step === 3 ? GR : 0xffc47a);
      lastStep = step;
    }
    // the page forms the real piece in the core: the layered Item steps aside until the next Item is started
    const choice = [st.mode, s.step, s.material, s.font, st.colorHex, st.word].join('|');
    if (st.fab) hideItem = made = true; else if (lastFab) shown = choice; else if (hideItem && choice !== shown) hideItem = false;
    hideK += ((hideItem ? 1 : 0) - hideK) * ease(dt * 6); liftK += ((made ? 1 : 0) - liftK) * ease(dt * 6);   // the finished piece keeps the centre; the next Item is laid out above it
    if (!!st.fab !== lastFab) { lastFab = !!st.fab; if (st.fab) { fire(GR); setExplode(0); } else { doneT = 0; fire(0xffffff); } }
    if (!st.fab && doneT < 1.4) p = 1;                                              // hold the full meter while the Item is filed
    // the reactor: held down it charges, a full ring ignites; let go early and it winds down
    if (gesture && gesture.hold && !gesture.procHold && !gesture.fired && procDone && !st.fab) { charge = Math.min(1, charge + hdt / 1.1); if (charge >= 1) { gesture.fired = true; charge = 0; burst(GR); fire(GR); if (onAction) onAction('fabricate'); } } else charge = Math.max(0, charge - dt * 2.2);
    if (injecting && !injecting.g.parent) injecting = null; if (carry && !carry.t.g.parent) { carry = null; cursor(''); }      // the craft changed under the hand: its objects are gone
    const CG = charge; nudge = Math.max(0, nudge - dt * 0.8); fx.t += dt / 0.6;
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
      D.tiles.forEach((t, k) => {
        const on = k === sel ? 1 : 0, hv = now && hov && hov.type === 'opt' && hov.kind === D.kind && hov.i === k ? 1 : 0, held = carry && carry.t === t;
        t.lift += (on - t.lift) * ease(dt * 12); t.hov += (hv - t.hov) * ease(dt * 14); t.carry += ((held || t.inj >= 0 ? 1 : 0) - t.carry) * ease(dt * 10);
        if (t.inj >= 0) {      // drawn into the core
          t.inj += dt / 0.34; const e = Math.min(1, t.inj); D.row.worldToLocal(_v.copy(coreAim())); t.g.position.lerp(_v, reduce ? 1 : e * e); t.s = 2.3 * (1 - e * 0.8);
          if (t.inj >= 1) { t.inj = -1; t.g.position.copy(t.home); t.s = 0.01; land(D, t); }
        } else if (held) { D.row.worldToLocal(_v.copy(t.to)); t.g.position.lerp(_v, ease(dt * 22)); t.s += (2.3 - t.s) * ease(dt * 10); }
        else { _v.copy(t.home); _v.z = t.lift * 0.09 + t.hov * 0.14; _v.y = t.lift * 0.02 + t.hov * 0.03; t.g.position.lerp(_v, ease(dt * 9)); t.s += (1 + t.lift * 0.14 + t.hov * 0.18 - t.s) * ease(dt * 10); }
        t.g.scale.setScalar(Math.max(0.001, t.s));
        const b = dim * (0.42 + 0.58 * Math.max(t.lift, t.hov)); t.m.material.opacity = b * (t.body ? 1 - t.carry : 1) + (t.body ? 0 : t.carry * (1 - b)); for (const m of t.mats) m.opacity = m.userData.base * Math.min(1, b + t.carry);
        if (t.body) { t.body.rotation.y += dt * t.body.userData.spin * (1 + t.hov * 3 + t.carry * 7) * motion; t.body.rotation.x = Math.sin(time * 0.8 + k) * 0.25 * motion; }
      });
      const tx = sel >= 0 && D.tiles[sel] ? D.tiles[sel].home.x : 0; D.selX += (tx - D.selX) * ease(dt * 14); D.cursor.position.x = D.selX; D.cursor.visible = sel >= 0;
      D.cursor.material.opacity = dim * (0.75 + 0.25 * Math.sin(time * 5) * motion * D.on); D.cursor.material.color.setHex(done ? GR : now ? 0xffffff : CY);
    });
    // the docking ring: opens when something is in the hand, tightens and turns green when it may be let go
    const wIn = carry && carry.inWell, wT = carry ? (wIn ? 1 : 0.55 + 0.2 * Math.sin(time * 6) * motion) : injecting ? 1 : inProc ? 0.45 + 0.55 * act : nudge * 0.6; well.mat.opacity += (wT - well.mat.opacity) * ease(dt * 10); well.line.opacity = well.mat.opacity * 0.7; well.label.material.opacity = carry || inProc ? 0.95 : 0; well.segs.forEach((m, i) => { m.material.opacity += ((inProc ? (i < Math.ceil(proc.k * 48) ? 1 : 0.12) : 0) - m.material.opacity) * ease(dt * 14); m.material.color.setHex(proc.k > 0.8 ? GR : AM); });
    well.mat.color.setHex(wIn || injecting ? GR : AM); well.line.color.copy(well.mat.color); well.visible = well.mat.opacity > 0.01; if (camera) { core.worldToLocal(well.position.copy(coreAim())); well.quaternion.copy(camera.quaternion); } else well.position.y = item.position.y; /* the ring faces the eye from wherever the core is seen */ well.ring.rotation.z += dt * (wIn ? 2.4 : 0.5) * motion; well.s = (well.s || 1) + ((wIn ? 0.78 : inProc ? 1.1 - 0.25 * proc.k : 1) - (well.s || 1)) * ease(dt * 12); well.ring.scale.setScalar(well.s);
    const ct = carry ? carry.t : injecting; tether.visible = !!ct && !reduce;
    if (ct) { ct.g.getWorldPosition(_v); core.worldToLocal(_v); core.worldToLocal(_p.copy(coreAim())); tether.geometry.setFromPoints([_v.clone(), _p.clone()]); tether.material.color.set(ct.color); tether.material.opacity = carry && !carry.inWell ? 0.35 + 0.25 * Math.sin(time * 14) : 0.95; }
    // the rig takes the colour in the hand, then the colour that was locked
    _col.set(carry && carry.D.kind === 'color' ? carry.t.color : s.color || CY); for (const R of rings) if (R.col === CY) for (const m of R.mats) m.color.lerp(_col, ease(dt * 5));

    // status, progress, tools
    statusG.scale.setScalar(boot(0.3));
    gates.forEach((G, i) => { const now = i < 3 ? !s.ready && step === i : !!s.ready; G.on += ((now ? 1 : 0) - G.on) * ease(dt * 8); G.m.position.x = -G.on * 0.08; G.m.position.z = G.on * 0.1; G.m.material.opacity = now ? 0.85 + 0.15 * Math.sin(time * 4.2) * motion : (i < step || st.fab) ? 0.7 : 0.35; });
    const lit = p * bars.length; bars.forEach((b, i) => { const on = i < Math.round(lit); b.material.opacity += ((on ? 0.95 : 0.12) - b.material.opacity) * ease(dt * 10); b.material.color.setHex(st.fab || s.ready ? GR : i >= 12 ? AM : CY); b.scale.y = on ? 1 : 0.5; });
    const litS = p * SEG; segs.forEach((m, i) => { const on = i < Math.round(litS); m.material.opacity += ((on ? 0.95 : 0.1) - m.material.opacity) * ease(dt * 10); m.material.color.setHex(st.fab || s.ready ? GR : CY); });
    tools.forEach((T, i) => { const on = state.tool === i || (st.fab && Math.floor(time * 3) % 4 === i) ? 1 : 0; T.on += (on - T.on) * ease(dt * 10); T.m.position.z = T.on * 0.08; T.m.material.opacity = 0.5 + 0.45 * T.on; });
    emitters.forEach((E, i) => { const on = tools[i].on; E.beam.material.opacity = Math.max(on, CG) * (0.55 + 0.35 * Math.sin(time * 18 + i) * motion); E.head.material.opacity = 0.3 + 0.7 * on; E.g.scale.setScalar(boot(0.5) * (1 + on * 0.25)); });

    // front desk
    desk.scale.setScalar(boot(0.45)); desk.position.set(0, portrait ? 0.86 : 0.96, portrait ? 1.75 : 1.5);
    const armed = procDone && !st.fab, fh = hov && hov.type === 'action' ? 0.06 : 0; fab.scale.setScalar(1 + (armed ? 0.035 * Math.sin(time * 4.2) * motion : 0) + state.pulse * 0.05 + fh - CG * 0.08);
    fab.segs.forEach((m, i) => { const on = st.fab ? i < Math.round(p * CH) : CG > 0 ? i < Math.ceil(CG * CH) : armed && Math.floor(time * 14) % CH === i; m.material.opacity += ((on ? 1 : armed ? 0.22 : 0.08) - m.material.opacity) * ease(dt * 14); m.material.color.setHex(st.fab || CG > 0.75 ? GR : AM); });
    fab.halo.material.opacity = armed ? 0.55 + 0.4 * Math.sin(time * 4.2) * motion : st.fab ? 0.9 : 0.12; fab.halo.scale.setScalar(armed ? 1.03 + 0.03 * Math.sin(time * 4.2) * motion : 1);
    state.explodeA += ((state.explodeT || 0) - state.explodeA) * ease(dt * 7); const E = state.explodeA;
    rail.knob.position.x = -RAIL_W / 2 + E * RAIL_W; rail.knob.rotation.z = time * 1.2 * motion; rail.fill.scale.x = Math.max(0.001, E * RAIL_W); rail.fill.position.x = -RAIL_W / 2 + E * RAIL_W / 2;

    // the Item
    if (!spin.held) { spin.yaw += spin.vel * dt; spin.vel *= Math.exp(-dt * 1.6); if (Math.abs(spin.vel) < 0.15) spin.yaw += (Math.round(spin.yaw / TAU) * TAU - spin.yaw) * ease(dt * 2.2); }
    const fabA = st.fab ? 1 : 0; update.fab = (update.fab || 0) + (fabA - (update.fab || 0)) * ease(dt * 5); const F = update.fab;
    item.rotation.y = spin.yaw + E * -0.72 + Math.sin(time * 0.5) * 0.12 * motion * (1 - E); item.rotation.x = E * 0.1;
    zoomK += (zoomT - zoomK) * ease(dt * 10); itemHit.scale.setScalar(zoomK); item.position.x = Math.sin(time * 70) * 0.008 * Math.max(CG, act * 0.6) * motion; item.visible = hideK < 0.97; item.scale.setScalar(Math.max(0.001, boot(0.05) * (1 + state.pulse * 0.06) * (1 - hideK) * (1 - liftK * 0.2) * zoomK)); item.position.y = liftK * 0.62 - hideK * 0.5; itemHit.position.y = item.position.y;
    layers.forEach((L, i) => {
      L.g.position.z = (i - 2) * (0.012 + E * 0.4) + Math.sin(time * 1.1 + i) * 0.012 * E * motion;
      if (L.face) { const e = fx.t < 1 && !reduce ? 1 - Math.pow(1 - fx.t, 3) : 1; L.face.scale.set(fx.kind === 'material' && i === 1 ? Math.max(0.001, e) : 1, fx.kind === 'font' && i >= 2 ? Math.max(0.001, e) : 1, 1); if (fx.kind === 'color' && i === 3) L.face.scale.setScalar(1 + (1 - e) * 0.4); }      // the injected choice is written in: wiped, unfolded, flooded
      const k = (1 - hideK) * (i === 3 && !(s.color || step >= 2) ? 0.25 : 1) * (i === 2 && step < 1 ? 0.75 : 1);
      for (const m of L.mats) m.opacity = m.userData.base * k;
      L.tag.material.opacity = E * 0.95; L.lead.material.opacity = E * 0.8; L.tag.visible = E > 0.02;
      if (L.bolts) for (const b of L.bolts) { b.position.x = b.userData.dir[0] * (IW * 0.5 + E * 0.16); b.position.y = b.userData.dir[1] * (IH * 0.53 + E * 0.12); b.rotation.z = time * 2 * motion; }
    });
    const speed = 1 + F * 5 + state.pulse * 2 + CG * 9 + act * 4 + (carry && carry.inWell ? 2.5 : 0);
    rings.forEach(R => { R.spin.rotation.z += dt * R.w * 2.2 * speed * motion; }); shell.rotation.y += dt * 0.05 * speed * motion; shell.material.opacity = 0.05 + F * 0.1 + CG * 0.22;
    scan.position.y = Math.sin(time * (0.9 + F * 3)) * 0.78 * (motion || 0); bands.forEach(b => { b.material.map.offset.x += dt * b.userData.speed * speed * motion; });
    sparks.rotation.y -= dt * 0.07 * speed * motion; sparks.material.opacity = 0.45 + F * 0.4 + CG * 0.5; sparks.scale.setScalar(1 - 0.5 * CG);
    dial.rotation.z += dt * 0.03 * motion; dial2.rotation.z -= dt * 0.05 * speed * motion; cone.material.opacity = 0.025 + 0.01 * Math.sin(time * 2) * motion + F * 0.05 + CG * 0.14;
    state.pulse = Math.max(0, state.pulse - dt * 2.5);
    shockT += dt; const sk = shockT / 0.9; shock.visible = sk < 1 && !reduce; if (shock.visible) { shock.scale.setScalar(0.3 + sk * 2.6); shock.material.opacity = (1 - sk) * 0.8; shock.material.color.setHex(shockCol); }
    burstT += dt; burstP.visible = burstT < 0.9 && !reduce; if (burstP.visible) { const d = Math.exp(-dt * 3.2); for (let j = 0; j < BN * 3; j++) { bPos[j] += bVel[j] * dt; bVel[j] *= d; } burstP.geometry.attributes.position.needsUpdate = true; burstP.material.opacity = 1 - burstT / 0.9; }

    // the process dial: the chosen craft comes to the front; a thrown ring coasts, then the nearest key is taken
    const sel = Math.max(0, HOLO_CRAFTS.indexOf(st.mode)), home = -craftKeys[sel].a;
    if (!ringS.held) {
      if (Math.abs(ringS.vel) > 0.4) { ringS.rot += ringS.vel * dt; ringS.vel *= Math.exp(-dt * 3.6); }
      else {
        if (ringS.settle) { ringS.settle = false; ringS.vel = 0; const i = ((Math.round(-ringS.rot / TAU * N) % N) + N) % N; if (HOLO_CRAFTS[i] !== st.mode && onCraft) onCraft(HOLO_CRAFTS[i]); }
        let d = (home - ringS.rot) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ringS.rot += d * ease(dt * 6);
      }
    }
    ring.scale.setScalar(0.6 + 0.4 * boot(0));
    // every key stays readable: the ring is folded onto the front half, and a key crossing the back seam fades as it swaps sides
    // on a narrow screen fourteen keys are too small to tap: five large ones show, the rest come round with a swipe
    const fold = portrait ? 1.15 : FOLD, big = portrait ? 1.5 : 1, hf = portrait ? 0 : Math.PI / N; ringS.fold = fold;
    craftKeys.forEach((k, i) => {
      let th = (k.a + ringS.rot) % TAU; if (th > Math.PI + hf) th -= TAU; if (th <= -Math.PI + hf) th += TAU;      // the seam sits half a key past the back, so no key rests on it
      const ph = th * fold + 0.07 * Math.tanh(th / 0.2), seam = portrait ? clamp((1.12 - Math.abs(th)) / 0.2, 0, 1) : clamp(Math.min(Math.PI + hf - th, th + Math.PI - hf) / 0.2, 0, 1);
      k.g.position.x = Math.sin(ph) * RING_R; k.g.position.z = Math.cos(ph) * RING_R; k.g.rotation.y = ph * 0.55;
      const on = i === sel ? 1 : 0; k.on += (on - k.on) * ease(dt * 9); k.g.position.y = k.on * 0.16; k.g.scale.setScalar(Math.max(0.001, (0.84 + k.on * 0.41) * seam * big)); k.g.visible = seam > 0.02; k.p.material.opacity = (0.55 + 0.45 * k.on) * seam;
    });
    floor.scale.setScalar(0.5 + 0.5 * boot(0)); slate.scale.setScalar(boot(0.25));
  }

  return { root, pickables, state, select,
    setActive(v) { v = !!v; if (v && !state.active) bootT = 0; state.active = v; root.visible = v; },
    setExplode, goTo, update };
}
