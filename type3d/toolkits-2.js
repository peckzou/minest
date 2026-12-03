/* Magic Type Workshop 2.0 — the tool wall, moved to the left of the room and made the place a craft is chosen.
   Built on toolkits.js (1.0, left as it is): the same trays and tools. The board now hangs on the back wall to the
   left of the console, three rows of five; tap a tray and that craft is the one in hand (ctx.choose). `pickables`
   are the trays' hit plates; hover(id) lifts the tray under the pointer.
   Arriving at the cart is an assembly in stages (DOCK): the tray seats in its rail, the four tools drop into place one
   by one, four clamps close, the lock lamp goes green. ctx.onStage(name, i) is called at each stage, for the sound.
   Once locked, the four tools are in use (2026-12-03): each is one of the station's four controls (TOOL_ROLES).
   `toolPickables` are their hit boxes on the cart; use(i, target, opts) lifts tool i out of the tray, carries it to a
   point in the room, works there (two strokes, or for as long as it is held) and brings it back. */
import { KITS, TOOL_NAMES } from './toolkits.js';
export { KITS, TOOL_NAMES };
export const WALL = { x: -4.82, y: 1.98, z: -1.35, cols: 5, colW: 0.58, rowH: 0.64 };
export const DOCK = { seat: 0.16, tool0: 0.26, toolGap: 0.13, clamp: 0.8, lock: 1, secs: 1.7 };      // fractions of the docking time
export function dockStages(a, b) {      // the stages passed going from a to b (b > a), in order
  const out = [], add = (at, name, i) => { if (a < at && b >= at) out.push([name, i]); };
  add(DOCK.seat, 'seat'); for (let i = 0; i < 4; i++) add(DOCK.tool0 + i * DOCK.toolGap, 'tool', i); add(DOCK.clamp, 'clamp'); add(DOCK.lock, 'lock'); return out;
}
/* a tool in use: the tray's four tools are the station's four controls, in this order */
export const TOOL_ROLES = ['lever', 'valve', 'sw', 'pack'];
export const TOOL_ZH = { torch: '喷灯', tubes: '玻璃管', pliers: '钳子', bulb: '灯泡', spool: '线轴', nozzle: '喷嘴', spatula: '刮刀', calipers: '卡尺', mallet: '木槌', chisel: '凿子', gouge: '圆凿', saw: '锯',
  screwdriver: '螺丝刀', coil: '线圈', mould: '模具', ladle: '长勺', bottle: '色瓶', blocks: '积木', ruler: '直尺', brush: '毛刷', trowel: '抹刀', bricks: '砖块', level: '水平尺', hammer: '铁锤', pick: '冰锥',
  tongs: '夹钳', point: '尖錾', stylus: '刻笔', leaf: '金箔', can: '喷壶', shears: '园艺剪', pot: '花盆', knife: '裁刀', cards: '卡纸', pipe: '吹管', sphere: '水晶球', block: '玻璃坯', cloth: '抛光布', wheel: '砂轮' };
export const USE = { out: 0.3, work: 0.7, secs: 1.5, strokes: 2 };      // fractions of the time: carried out, working, carried back
export function usePose(u) {      // where a tool in use is: travel 0 (in its tray) … 1 (at the work), and how far into a stroke
  const c = x => x < 0 ? 0 : x > 1 ? 1 : x, s = x => x * x * (3 - 2 * x), w = c((u - USE.out) / (USE.work - USE.out)), working = u >= USE.out && u < USE.work;
  return { travel: s(c(u / USE.out)) * (1 - s(c((u - USE.work) / (1 - USE.work)))), work: working ? w : 0, strike: working ? Math.abs(Math.sin(w * Math.PI * USE.strokes)) : 0 };
}
export function useStrokes(a, b) { let n = 0; for (let k = 0; k < USE.strokes; k++) { const at = USE.out + (USE.work - USE.out) * (k + 0.5) / USE.strokes; if (a < at && b >= at) n++; } return n; }      // strokes landed going from a to b
export function slotOf(i) { const c = i % WALL.cols, r = Math.floor(i / WALL.cols); return { x: WALL.x + (c - (WALL.cols - 1) / 2) * WALL.colW, y: WALL.y + (1 - r) * WALL.rowH }; }

export function installToolkits(ctx) {
  const { THREE, scene, M, glassMat, std, canvasTex, mesh, B, C, V, sm, reduce, ROOM, MODES, craft, onStage } = ctx;
  const col = (c, o = {}) => std(Object.assign({ color: c, roughness: 0.5 }, o));
  const red = col(0xa3261e), yellow = col(0xd9a520), green = col(0x2f6b4a), clay = col(0xb5603a, { roughness: 0.85 }), cream = col(0xe8dcc0, { roughness: 0.9 }), dark = col(0x1d1612, { roughness: 0.8 }),
    gold = col(0xe2b84a, { metalness: 0.9, roughness: 0.25, envMapIntensity: 1 }), blue = col(0x2b5a9a), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.1, 0.5) });
  const cyl = (g, r, l, m, y = 0, x = 0, rz = 0, r2 = r) => { const o = mesh(C(r, l, 12, r2), m, g, x, y, 0); o.rotation.z = rz; return o; };
  const box = (g, w, h, d, m, y = 0, x = 0, rz = 0) => { const o = mesh(B(w, h, d), m, g, x, y, 0); o.rotation.z = rz; return o; };
  const ball = (g, r, m, y = 0, x = 0) => mesh(new THREE.SphereGeometry(r, 14, 10), m, g, x, y, 0);
  const cone = (g, r, l, m, y = 0, flip = false) => { const o = mesh(new THREE.ConeGeometry(r, l, 12), m, g, 0, y, 0); if (flip) o.rotation.z = Math.PI; return o; };
  const jaws = (g, len, m, grip) => { for (const s of [-1, 1]) { box(g, 0.012, 0.15, 0.008, grip, -0.07, s * 0.022, s * -0.14); box(g, 0.01, len, 0.006, m, len / 2 - 0.005, s * 0.008, s * 0.05); } cyl(g, 0.009, 0.012, M.brass, 0, 0, Math.PI / 2).rotation.x = Math.PI / 2; };
  /* each tool is drawn upright, about 0.3 m long, lying on its tray */
  const TOOLS = {
    torch: g => { cyl(g, 0.022, 0.15, M.brass, -0.06); cyl(g, 0.008, 0.11, M.steel, 0.07); cone(g, 0.012, 0.035, blue, 0.14); cyl(g, 0.012, 0.02, M.iron, -0.0, 0.03, Math.PI / 2); },
    tubes: g => { for (const x of [-0.022, 0, 0.022]) cyl(g, 0.008, 0.3, glassMat, 0, x); box(g, 0.07, 0.014, 0.012, M.oak, -0.1); box(g, 0.07, 0.014, 0.012, M.oak, 0.1); },
    pliers: g => jaws(g, 0.07, M.steel, red),
    shears: g => jaws(g, 0.15, M.steel, green),
    tongs: g => { for (const s of [-1, 1]) box(g, 0.008, 0.31, 0.006, M.iron, 0, s * 0.014, s * 0.05); },
    calipers: g => { for (const s of [-1, 1]) box(g, 0.008, 0.27, 0.005, M.steel, -0.01, s * 0.03, s * -0.2); cyl(g, 0.012, 0.012, M.brass, 0.12, 0, Math.PI / 2).rotation.x = Math.PI / 2; },
    bulb: g => { ball(g, 0.036, warm, 0.05); cyl(g, 0.016, 0.05, M.brass, -0.0); cyl(g, 0.006, 0.08, M.copper, -0.07); },
    spool: g => { cyl(g, 0.055, 0.012, M.walnut, 0.04, 0, 0); cyl(g, 0.055, 0.012, M.walnut, -0.04); cyl(g, 0.044, 0.07, col(0xd9d2c4)); },
    nozzle: g => { box(g, 0.06, 0.07, 0.04, M.iron, 0.07); cyl(g, 0.02, 0.07, M.brass, 0); cone(g, 0.014, 0.05, M.brass, -0.06, true); },
    spatula: g => { cyl(g, 0.011, 0.11, M.oak, -0.09); box(g, 0.032, 0.17, 0.003, M.steel, 0.05); },
    mallet: g => { cyl(g, 0.012, 0.25, M.oak, -0.03); cyl(g, 0.036, 0.09, M.walnut, 0.1, 0, Math.PI / 2); },
    hammer: g => { cyl(g, 0.011, 0.26, M.oak, -0.03); box(g, 0.09, 0.034, 0.034, M.iron, 0.105); },
    chisel: g => { cyl(g, 0.015, 0.12, M.oak, -0.08); cyl(g, 0.016, 0.014, M.brass, -0.015); box(g, 0.018, 0.16, 0.006, M.steel, 0.07); },
    gouge: g => { cyl(g, 0.013, 0.13, M.walnut, -0.08); cyl(g, 0.014, 0.014, M.copper, -0.01); cyl(g, 0.007, 0.16, M.steel, 0.075); },
    point: g => { cyl(g, 0.011, 0.24, M.steel, -0.02); cone(g, 0.011, 0.05, M.steel, 0.125); },
    saw: g => { box(g, 0.05, 0.23, 0.003, M.steel, 0.04); box(g, 0.07, 0.07, 0.02, M.oak, -0.11); },
    screwdriver: g => { cyl(g, 0.017, 0.1, red, -0.09); cyl(g, 0.0045, 0.17, M.steel, 0.045); },
    coil: g => { for (const z of [0, 0.012]) { const o = mesh(new THREE.TorusGeometry(0.05, 0.008, 8, 24), M.copper, g, 0, 0, z); void o; } },
    mould: g => { box(g, 0.1, 0.13, 0.03, M.enamel, 0); for (const [x, y] of [[-0.025, 0.03], [0.025, 0.03], [-0.025, -0.03], [0.025, -0.03]]) box(g, 0.035, 0.045, 0.034, dark, y, x); },
    ladle: g => { cyl(g, 0.006, 0.24, M.steel, -0.03); mesh(new THREE.SphereGeometry(0.034, 14, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), M.steel, g, 0, 0.12, 0).rotation.x = Math.PI / 2; },
    bottle: g => { cyl(g, 0.03, 0.14, col(0x8a4a6a, { transparent: true, opacity: 0.75 }), -0.04); cyl(g, 0.012, 0.05, glassMat, 0.055); cyl(g, 0.014, 0.02, M.oak, 0.09); },
    blocks: g => { box(g, 0.07, 0.07, 0.05, red, -0.09); box(g, 0.07, 0.07, 0.05, yellow, -0.015); box(g, 0.07, 0.07, 0.05, blue, 0.06); },
    bricks: g => { for (const [y, x] of [[-0.08, 0], [-0.025, 0.012], [0.03, -0.01]]) box(g, 0.1, 0.048, 0.045, clay, y, x); },
    ruler: g => { box(g, 0.03, 0.31, 0.003, M.brass, 0); for (let i = 0; i < 7; i++) box(g, 0.012, 0.002, 0.004, dark, -0.13 + i * 0.043, -0.008); },
    level: g => { box(g, 0.036, 0.3, 0.02, yellow, 0); cyl(g, 0.01, 0.04, col(0x9be28a, { transparent: true, opacity: 0.8 }), 0); },
    brush: g => { cyl(g, 0.009, 0.2, M.oak, -0.04); box(g, 0.022, 0.02, 0.014, M.brass, 0.07); box(g, 0.03, 0.06, 0.012, dark, 0.11); },
    trowel: g => { cyl(g, 0.013, 0.1, M.oak, -0.1); cyl(g, 0.005, 0.04, M.steel, -0.035); const b = mesh(new THREE.ConeGeometry(0.05, 0.16, 3), M.steel, g, 0, 0.06, 0); b.scale.z = 0.08; },
    pick: g => { cyl(g, 0.013, 0.12, M.oak, -0.09); cone(g, 0.008, 0.19, M.steel, 0.065); },
    stylus: g => { cyl(g, 0.007, 0.24, M.brass, -0.02); cone(g, 0.007, 0.04, M.steel, 0.12); },
    leaf: g => { box(g, 0.085, 0.085, 0.002, gold, 0.02, 0, 0.12); box(g, 0.09, 0.09, 0.004, cream, -0.03, 0.006, -0.05); },
    can: g => { cyl(g, 0.045, 0.11, green, -0.04); cyl(g, 0.008, 0.14, green, 0.06, 0.06, -0.9); const o = mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 14, Math.PI), green, g, -0.045, -0.03, 0); o.rotation.z = Math.PI / 2; },
    pot: g => { cyl(g, 0.03, 0.08, clay, -0.03, 0, 0, 0.045); cyl(g, 0.004, 0.09, green, 0.05); ball(g, 0.016, green, 0.1); },
    knife: g => { cyl(g, 0.011, 0.12, M.iron, -0.08); box(g, 0.016, 0.1, 0.003, M.steel, 0.03, 0.004, -0.12); },
    cards: g => { for (let i = 0; i < 4; i++) box(g, 0.1, 0.15, 0.004, i % 2 ? cream : M.paper, 0, (i - 1.5) * 0.008, (i - 1.5) * 0.06).position.z = i * 0.005; },
    pipe: g => { cyl(g, 0.007, 0.3, M.steel, -0.03); ball(g, 0.034, glassMat, 0.135); cyl(g, 0.012, 0.05, M.oak, -0.16); },
    sphere: g => { ball(g, 0.055, glassMat, 0.02); cyl(g, 0.04, 0.02, M.brass, -0.05, 0, 0, 0.03); },
    block: g => { box(g, 0.075, 0.13, 0.04, glassMat, 0.01); box(g, 0.09, 0.02, 0.05, M.walnut, -0.07); },
    cloth: g => { box(g, 0.1, 0.1, 0.012, cream, 0, 0, 0.08); box(g, 0.1, 0.012, 0.014, blue, 0.03, 0, 0.08); },
    wheel: g => { cyl(g, 0.055, 0.022, cream, 0.05, 0, 0).rotation.x = Math.PI / 2; cyl(g, 0.006, 0.17, M.steel, -0.05); cyl(g, 0.014, 0.07, M.oak, -0.13); },
  };

  /* a tray: a walnut board, four tools side by side, the craft's name on a plate */
  const TW = 0.56, TH = 0.5;
  function buildTray(id) {
    const g = new THREE.Group();
    mesh(B(TW, TH, 0.018), M.walnut, g, 0, 0, 0); for (const sy of [-1, 1]) mesh(B(TW, 0.014, 0.03), M.brass, g, 0, sy * (TH / 2 - 0.007), 0.008);
    g.userData.tools = KITS[id].map((name, i) => { const t = new THREE.Group(); t.position.set((i - 1.5) * 0.132, 0.035, 0.03); g.add(t); TOOLS[name](t); return t; });
    const tex = canvasTex(256, 36, (x, w, h) => { x.fillStyle = '#9b7231'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5b3d12'; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4);
      x.fillStyle = '#2d1c08'; x.font = '700 20px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(MODES[id] ? MODES[id].label : id).toUpperCase().slice(0, 18), w / 2, h / 2 + 1); });
    mesh(new THREE.PlaneGeometry(0.4, 0.056), std({ map: tex, roughness: 0.4, metalness: 0.6 }), g, 0, -TH / 2 + 0.05, 0.012);
    return g;
  }
  /* the wall board and the empty outlines */
  const ids = Object.keys(KITS).filter(id => MODES[id]), WZ = WALL.z + 0.05, home = new Map(), wallQ = new THREE.Quaternion(), pickables = [];
  const BW = WALL.cols * WALL.colW + 0.14, BH = Math.ceil(ids.length / WALL.cols) * WALL.rowH + 0.1;
  mesh(B(BW, BH, 0.03), M.peg, scene, WALL.x, WALL.y, WALL.z + 0.02); for (const sy of [-1, 1]) mesh(B(BW + 0.06, 0.05, 0.05), M.walnut, scene, WALL.x, WALL.y + sy * (BH / 2 + 0.01), WALL.z + 0.03);
  for (const sx of [-1, 1]) mesh(B(0.05, BH + 0.07, 0.05), M.walnut, scene, WALL.x + sx * (BW / 2 + 0.01), WALL.y, WALL.z + 0.03);
  { const tex = canvasTex(1024, 64, (x, w, h) => { x.fillStyle = '#9b7231'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5b3d12'; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#2d1c08'; x.font = '700 34px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('T O O L   S E T S   ·   T A P   T O   C H O O S E', w / 2, h / 2 + 2); });
    mesh(new THREE.PlaneGeometry(2.6, 0.16), std({ map: tex, roughness: 0.4, metalness: 0.6 }), scene, WALL.x, WALL.y + BH / 2 + 0.14, WALL.z + 0.03); }
  const outTex = canvasTex(128, 112, (x, w, h) => { x.fillStyle = '#3a2a1a'; x.fillRect(0, 0, w, h); x.setLineDash([8, 6]); x.strokeStyle = 'rgba(241,220,176,.7)'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = 'rgba(241,220,176,.85)'; x.font = '700 17px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.fillText('IN USE', w / 2, h / 2 + 6); });
  const outMat = std({ map: outTex, roughness: 0.9 });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const trays = ids.map((id, i) => { const sl = slotOf(i), pos = V(sl.x, sl.y, WZ);
    mesh(new THREE.PlaneGeometry(TW - 0.04, TH - 0.04), outMat, scene, pos.x, pos.y, WZ - 0.012);
    const hit = mesh(new THREE.PlaneGeometry(WALL.colW - 0.02, WALL.rowH - 0.02), hitMat, scene, pos.x, pos.y, WZ + 0.09); hit.userData.kit = id; pickables.push(hit);
    const g = buildTray(id); g.position.copy(pos); g.quaternion.copy(wallQ); scene.add(g); home.set(id, pos); return { id, g, t: 0, h: 0, d: 0 }; });
  /* the cart beside the left command wing: a slanted rest the tray in use lies on */
  const CART = V(-2.45, 0, 1.48), restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0.42, 0, 'YXZ')), rest = V(CART.x, 0.98, CART.z);
  { const g = new THREE.Group(); g.position.copy(CART); g.rotation.y = 0.35; scene.add(g);
    mesh(B(0.62, 0.03, 0.42), M.walnut, g, 0, 0.74, 0); mesh(B(0.56, 0.02, 0.36), M.oak, g, 0, 0.3, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mesh(B(0.03, 0.7, 0.03), M.iron, g, sx * 0.28, 0.39, sz * 0.18); mesh(C(0.03, 0.025, 10).rotateZ(Math.PI / 2), M.iron, g, sx * 0.28, 0.03, sz * 0.18); }
    const back = mesh(B(0.6, 0.5, 0.02), M.walnut, g, 0, 0.95, -0.04); back.rotation.x = -1.0 + Math.PI / 2 - Math.PI / 2; back.rotation.x = -1.0; back.position.set(0, 0.965, 0.0); back.translateZ(-0.022);
    mesh(B(0.6, 0.03, 0.05), M.brass, g, 0, 0.775, 0.16); }
  /* the dock on the cart: four clamps round the tray's place, and a lock lamp */
  const dock = new THREE.Group(); dock.position.copy(rest); dock.quaternion.copy(restQ); scene.add(dock);
  const clamps = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => { const pv = new THREE.Group(); pv.position.set(sx * (TW / 2 + 0.012), sy * (TH / 2 - 0.07), 0.0); dock.add(pv);
    mesh(B(0.016, 0.05, 0.05), M.steel, pv, 0, 0, 0.02); mesh(B(0.05, 0.05, 0.012), M.brass, pv, -sx * 0.02, 0, 0.046); return { pv, sx }; });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x1a0a06, emissive: 0xff3b1c, emissiveIntensity: 0.5, roughness: 0.3 });
  mesh(new THREE.SphereGeometry(0.016, 12, 10), lampMat, dock, 0, TH / 2 + 0.035, 0.02); mesh(B(0.09, 0.03, 0.02), M.iron, dock, 0, TH / 2 + 0.035, 0);
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, back = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };      // a small overshoot
  /* the tools on the cart can be taken up: a hit box over each, and the tray's own plate behind them */
  const TOOL_AT = i => V((i - 1.5) * 0.132, 0.035, 0.03), toolPickables = [];
  for (let i = 0; i < 4; i++) { const h = mesh(B(0.128, 0.44, 0.15), hitMat, dock, (i - 1.5) * 0.132, 0.03, 0.08); h.userData.kitTool = i; toolPickables.push(h); }
  { const h = mesh(B(TW + 0.06, TH + 0.06, 0.04), hitMat, dock, 0, 0, 0.0); h.userData.kitTray = true; toolPickables.push(h); }
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.2, 1.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glows = [0, 1, 2, 3].map(i => mesh(new THREE.PlaneGeometry(0.118, 0.4), glowMat.clone(), dock, (i - 1.5) * 0.132, 0.035, 0.012));
  const uses = [null, null, null, null], lift = [0, 0, 0, 0]; let hotTool = -1, clock = 0;
  const _a = V(), _b = V(), _up = V(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qi = new THREE.Quaternion(), UPY = V(0, 1, 0);
  function settle(k, i) { const t = k.g.userData.tools[i]; t.position.copy(TOOL_AT(i)); t.quaternion.identity(); t.scale.setScalar(1); uses[i] = null; }
  function use(i, target, o = {}) {
    if (!docked || docked.d < 1 || !(i >= 0 && i < 4) || !target) return false;
    const u = uses[i];
    if (u && u.u < USE.work) { u.target.copy(target); u.hold = !!o.hold; u.inspect = !!o.inspect; return true; }      // already out: go on from where it is
    uses[i] = { u: 0, k: docked, target: target.clone(), hold: !!o.hold, inspect: !!o.inspect }; say('toolout', i); return true;
  }
  function release(i) { const u = uses[i]; if (u) u.hold = false; }
  function updateUses(dt, dk) {
    clock += dt;
    for (let i = 0; i < 4; i++) {
      const u = uses[i], on = dk && dk.d === 1;
      const want = on && !u && i === hotTool ? 1 : 0; lift[i] += (want - lift[i]) * (reduce ? 1 : 1 - Math.exp(-dt * 18));
      glows[i].material.opacity = on ? 0.05 + 0.04 * Math.sin(clock * 2.4 - i * 0.7) + 0.3 * lift[i] + (u ? 0.25 : 0) : 0;
      if (!u) { if (on) { const t = dk.g.userData.tools[i]; t.position.z = 0.03 + 0.045 * lift[i]; t.scale.setScalar(1 + 0.1 * lift[i]); } continue; }
      if (u.k !== dk || !on) { settle(u.k, i); continue; }      // the craft changed under it: back in its tray at once
      const u0 = u.u, mid = (USE.out + USE.work) / 2; u.u = reduce && !u.hold ? 1 : Math.min(1, u.u + dt / USE.secs);
      if (u.hold && u.u > mid) { u.u = mid; u.held = (u.held || 0) + dt; } else if (!u.inspect) for (let n = useStrokes(u0, u.u); n > 0; n--) say('stroke', i);
      if (u.u >= 1) { settle(dk, i); say('toolback', i); continue; }
      const t = dk.g.userData.tools[i], P = usePose(u.u), g = dk.g, strike = u.hold && u.held ? 0.5 + 0.5 * Math.sin(u.held * 9) : P.strike;
      g.updateMatrixWorld(); _a.copy(TOOL_AT(i)); _b.copy(u.target); g.worldToLocal(_b); _qi.copy(g.quaternion).invert(); _up.copy(UPY).applyQuaternion(_qi);
      t.position.lerpVectors(_a, _b, P.travel).addScaledVector(_up, Math.sin(Math.PI * P.travel) * 0.22 + (u.inspect ? 0 : -0.05 * strike * P.travel));
      /* at the work the tool stands tip down over the control and strikes; shown to the eye it stands upright and turns once */
      if (u.inspect) _qa.setFromAxisAngle(UPY, P.work * Math.PI * 2 + 0.4);
      else { _qa.setFromEuler(new THREE.Euler(Math.PI - 0.55 + 0.5 * strike, 0.5, 0, 'YXZ')); }
      _qb.copy(_qi).multiply(_qa); t.quaternion.identity().slerp(_qb, P.travel); t.scale.setScalar(1 + (u.inspect ? 0.6 : 0.35) * P.travel);
    }
  }
  let quiet = true, docked = null, clampA = 0;
  const say = (name, i) => { if (!quiet && onStage) onStage(name, i); };
  const _p = V(), _q = new THREE.Quaternion();
  let hovered = null;
  function update(dt) {
    const want = craft(); let dk = null;
    for (const k of trays) {
      const to = k.id === want ? 1 : 0, hv = k.id === hovered && !to ? 1 : 0;
      if (k.h !== hv && k.t === 0) { k.h = reduce ? hv : Math.max(0, Math.min(1, k.h + (hv ? dt : -dt) / 0.14)); k.g.position.z = WZ + 0.05 * k.h; k.g.scale.setScalar(1 + 0.06 * k.h); }
      if (to && k.t === 1) {      // on the cart: seat · four tools · clamps · lock
        dk = k;
        if (k.d < 1) { const d0 = k.d; k.d = reduce ? 1 : Math.min(1, k.d + dt / DOCK.secs); for (const [n, i] of (reduce ? [['lock']] : dockStages(d0, k.d))) say(n, i); if (k.d === 1) quiet = false; pose(k); }
        continue;
      }
      if (k.t === to) continue;
      if (!to && k.d > 0) { k.d = 0; say('release'); }
      if (to && k.t === 0) say('lift');
      k.h = 0; k.g.scale.setScalar(1);
      k.t = reduce ? to : Math.max(0, Math.min(1, k.t + (to ? dt : -dt) / 1.4));
      pose(k, to);
    }
    docked = dk; updateUses(dt, dk);
    const wantC = dk && dk.d >= DOCK.clamp ? 1 : 0; clampA += (wantC - clampA) * (reduce ? 1 : 1 - Math.exp(-dt * 26));
    for (const c of clamps) c.pv.rotation.y = c.sx * 1.25 * (1 - clampA);
    const locked = dk && dk.d === 1; lampMat.emissive.setHex(locked ? 0x35ff7a : 0xff3b1c); lampMat.emissiveIntensity = locked ? 2.2 : 0.5;
  }
  /* where a tray is: on its way (t), then being seated (d). Its tools ride above it and drop in one by one. */
  function pose(k, to = 1) {
    const e = sm(k.t), h0 = home.get(k.id), g = k.g;
    g.position.lerpVectors(h0, rest, e); g.position.y += Math.sin(Math.PI * e) * 0.5; g.quaternion.copy(wallQ).slerp(restQ, e);
    const seat = to ? 1 - back(cl(k.d / DOCK.seat)) : 0;                       // held 7 cm off the dock, then pushed home
    if (to && k.t === 1) g.position.addScaledVector(_p.set(0, 0, 1).applyQuaternion(restQ), 0.07 * seat);
    g.userData.tools.forEach((t, i) => { const up = to ? cl(k.t * 3) * (1 - back(cl((k.d - DOCK.tool0 - i * DOCK.toolGap) / 0.09))) : 0; t.position.z = 0.03 + 0.085 * up; t.rotation.z = 0.22 * up * (i % 2 ? -1 : 1); });
  }
  return { update, pickables, toolPickables, use, release, using: i => !!uses[i], hoverTool(i) { hotTool = i >= 0 ? i : -1; }, cart: rest, hover(id) { hovered = id || null; }, get hovered() { return hovered; }, get dock() { return docked ? { id: docked.id, d: +docked.d.toFixed(2), locked: docked.d === 1 } : null; }, get state() { const on = trays.filter(k => k.t === 1).map(k => k.id); return { trays: trays.length, craft: craft(), onCart: on, moving: trays.some(k => k.t > 0 && k.t < 1) }; } };
}
