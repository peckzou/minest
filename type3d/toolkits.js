/* Magic Type Workshop — the tool wall: one set of tools for each craft, and the set in use on the cart by the station.
   installToolkits(ctx) is called once by workshop.html. On the right-hand wall hangs a board with a tray for every
   craft (its four tools, its name on a brass plate). The tray of the craft in hand leaves the wall — its place there
   shows an empty outline — and rests on the slanted cart beside the station while words are made with it; choose
   another craft and the trays change places. KITS (which tools each craft has) is plain data, tested in node. */
export const KITS = {
  neon:    ['torch', 'tubes', 'pliers', 'bulb'],            // bent glass tubes
  print:   ['spool', 'nozzle', 'spatula', 'calipers'],      // wound filament
  carve:   ['mallet', 'chisel', 'gouge', 'saw'],            // cut from a blank
  install: ['bulb', 'screwdriver', 'coil', 'pliers'],       // a board of bulbs
  jelly:   ['mould', 'ladle', 'spatula', 'bottle'],
  blocks:  ['blocks', 'mallet', 'ruler', 'brush'],
  build:   ['trowel', 'bricks', 'level', 'hammer'],
  ice:     ['pick', 'tongs', 'saw', 'chisel'],
  stone:   ['hammer', 'point', 'chisel', 'brush'],
  rune:    ['stylus', 'leaf', 'brush', 'point'],
  grow:    ['can', 'shears', 'trowel', 'pot'],
  card:    ['knife', 'ruler', 'cards', 'spatula'],          // cardstock
  orb:     ['pipe', 'tongs', 'torch', 'sphere'],            // memory orb
  trophy:  ['block', 'stylus', 'cloth', 'wheel'],           // glass trophy
};
export const TOOL_NAMES = ['torch', 'tubes', 'pliers', 'bulb', 'spool', 'nozzle', 'spatula', 'calipers', 'mallet', 'chisel', 'gouge', 'saw', 'screwdriver', 'coil', 'mould', 'ladle', 'bottle',
  'blocks', 'ruler', 'brush', 'trowel', 'bricks', 'level', 'hammer', 'pick', 'tongs', 'point', 'stylus', 'leaf', 'can', 'shears', 'pot', 'knife', 'cards', 'pipe', 'sphere', 'block', 'cloth', 'wheel'];

export function installToolkits(ctx) {
  const { THREE, scene, M, glassMat, std, canvasTex, mesh, B, C, V, sm, reduce, ROOM, MODES, craft } = ctx;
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
    KITS[id].forEach((name, i) => { const t = new THREE.Group(); t.position.set((i - 1.5) * 0.132, 0.035, 0.03); g.add(t); TOOLS[name](t); });
    const tex = canvasTex(256, 36, (x, w, h) => { x.fillStyle = '#9b7231'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5b3d12'; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4);
      x.fillStyle = '#2d1c08'; x.font = '700 20px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(MODES[id] ? MODES[id].label : id).toUpperCase().slice(0, 18), w / 2, h / 2 + 1); });
    mesh(new THREE.PlaneGeometry(0.4, 0.056), std({ map: tex, roughness: 0.4, metalness: 0.6 }), g, 0, -TH / 2 + 0.05, 0.012);
    return g;
  }
  /* the wall board and the empty outlines */
  const ids = Object.keys(KITS).filter(id => MODES[id]), WX = ROOM.x1 - 0.05, ZC = 1.25, home = new Map(), wallQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
  mesh(B(0.03, 1.5, 4.5), M.peg, scene, ROOM.x1 - 0.02, 1.68, ZC); for (const y of [0.92, 2.44]) mesh(B(0.05, 0.05, 4.56), M.walnut, scene, ROOM.x1 - 0.03, y, ZC);
  { const tex = canvasTex(1024, 64, (x, w, h) => { x.fillStyle = '#9b7231'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5b3d12'; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#2d1c08'; x.font = '700 34px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('T O O L S   ·   O N E   S E T   F O R   E A C H   C R A F T', w / 2, h / 2 + 2); });
    const s = mesh(new THREE.PlaneGeometry(3.2, 0.2), std({ map: tex, roughness: 0.4, metalness: 0.6 }), scene, ROOM.x1 - 0.06, 2.62, ZC); s.quaternion.copy(wallQ); }
  const outTex = canvasTex(128, 112, (x, w, h) => { x.fillStyle = '#3a2a1a'; x.fillRect(0, 0, w, h); x.setLineDash([8, 6]); x.strokeStyle = 'rgba(241,220,176,.7)'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = 'rgba(241,220,176,.85)'; x.font = '700 17px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.fillText('IN USE', w / 2, h / 2 + 6); });
  const outMat = std({ map: outTex, roughness: 0.9 });
  const trays = ids.map((id, i) => { const c = i % 7, r = Math.floor(i / 7), pos = V(WX, 2.05 - r * 0.66, ZC + (c - 3) * 0.62);
    const o = mesh(new THREE.PlaneGeometry(TW - 0.04, TH - 0.04), outMat, scene, WX + 0.012, pos.y, pos.z); o.quaternion.copy(wallQ);
    const g = buildTray(id); g.position.copy(pos); g.quaternion.copy(wallQ); scene.add(g); home.set(id, pos); return { id, g, t: 0 }; });
  /* the cart beside the left command wing: a slanted rest the tray in use lies on */
  const CART = V(-2.45, 0, 1.48), restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0.42, 0, 'YXZ')), rest = V(CART.x, 0.98, CART.z);
  { const g = new THREE.Group(); g.position.copy(CART); g.rotation.y = 0.35; scene.add(g);
    mesh(B(0.62, 0.03, 0.42), M.walnut, g, 0, 0.74, 0); mesh(B(0.56, 0.02, 0.36), M.oak, g, 0, 0.3, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mesh(B(0.03, 0.7, 0.03), M.iron, g, sx * 0.28, 0.39, sz * 0.18); mesh(C(0.03, 0.025, 10).rotateZ(Math.PI / 2), M.iron, g, sx * 0.28, 0.03, sz * 0.18); }
    const back = mesh(B(0.6, 0.5, 0.02), M.walnut, g, 0, 0.95, -0.04); back.rotation.x = -1.0 + Math.PI / 2 - Math.PI / 2; back.rotation.x = -1.0; back.position.set(0, 0.965, 0.0); back.translateZ(-0.022);
    mesh(B(0.6, 0.03, 0.05), M.brass, g, 0, 0.775, 0.16); }
  const _p = V(), _q = new THREE.Quaternion();
  function update(dt) {
    const want = craft();
    for (const k of trays) {
      const to = k.id === want ? 1 : 0; if (k.t === to) continue;
      k.t = reduce ? to : Math.max(0, Math.min(1, k.t + (to ? dt : -dt) / 1.4));
      const e = sm(k.t), h0 = home.get(k.id);
      k.g.position.lerpVectors(h0, rest, e); k.g.position.y += Math.sin(Math.PI * e) * 0.5; k.g.quaternion.copy(wallQ).slerp(restQ, e);
    }
  }
  return { update, get state() { const on = trays.filter(k => k.t === 1).map(k => k.id); return { trays: trays.length, craft: craft(), onCart: on, moving: trays.some(k => k.t > 0 && k.t < 1) }; } };
}
