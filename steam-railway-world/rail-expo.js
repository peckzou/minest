// The railway exhibition: the yards, sheds and showpieces that stand between the lines. Each is a model in the
// registry (SteamRail.models), so the layout places them by name and visitors can add more.
(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, K = window.SteamRailKit, Tr = () => window.SteamRailTrain;
  const { mat, add, box, cyl, cone, sph, beam, bake } = K;
  const live = o => { o.userData.live = true; return o; };
  const M = { rail: mat(0xb9bcc0, 0.32, 0.9), tie: mat(0x4a3526, 0.9), ballast: mat(0x77705f, 1), brick: mat(0x8f4532, 0.9), slate: mat(0x3a4040, 0.7), iron: mat(0x2c2c2e, 0.6, 0.5), cream: mat(0xe6dcc0, 0.85), green: mat(0x1f3a2c, 0.6), stone: mat(0xa39c8d, 0.9), wood: mat(0x6b4a2e, 0.9), red: mat(0xb8322a, 0.5), white: mat(0xf2ede0, 0.6), gold: mat(0xd8b24a, 0.3, 0.9), glass: mat(0x9fc4d0, 0.15, 0.3, { transparent: true, opacity: 0.45 }), coal: mat(0x121214, 1, 0, { flatShading: true }) };
  const LIVERY = [0x1f4a36, 0x6a1f1c, 0x1f3a5a, 0x1c1d20, 0x5a3a1c, 0x3d2a52];
  function base(town, name, x, z, p, dy = 0.02) { const g = new T.Group(); g.name = name; g.position.set(x, R.height(x, z).h + dy, z); g.rotation.y = p.rot || 0; town.add(g); return g; }
  // a length of plain track along z, on a bed of ballast
  function track(g, len, x = 0, z0 = 0, y = 0) { box(g, 1.5, 0.08, len, M.ballast, x, y + 0.02, z0 + len / 2); for (const s of [-0.3, 0.3]) box(g, 0.06, 0.08, len, M.rail, x + s, y + 0.14, z0 + len / 2); for (let k = 0; k < len / 0.6; k++) box(g, 1.0, 0.06, 0.16, M.tie, x, y + 0.07, z0 + 0.3 + k * 0.6); }
  // standing stock never moves, so its wheels and rods are merged into the model it stands in
  const still = o => { o.traverse(c => { c.userData.live = false; }); return o; };
  const stock = (g, o, x, z, y = 0.18, turn = 0) => { still(o).position.set(x, y, z); o.rotation.y = turn; g.add(o); return o; };
  const gable = (g, w, h, d, m, x, y, z, turn) => { const o = add(g, K.cached('prism'), m, x, y, z); o.scale.set(w, h, d); if (turn) o.rotation.y = Math.PI / 2; return o; };
  function sign(g, text, w, x, y, z, turn = 0, bg = '#20382c') { const tex = K.canvasTex(512, 64, (c, cw, ch) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#d8b24a'; c.lineWidth = 4; c.strokeRect(4, 4, cw - 8, ch - 8); c.fillStyle = '#f2ead2'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.fillText(text, cw / 2, 44); }); const o = live(add(g, new T.PlaneGeometry(w, w / 8), new T.MeshStandardMaterial({ map: tex, roughness: 0.6, side: T.DoubleSide }), x, y, z)); o.rotation.y = turn; return o; }
  const crowd = (g, ctx, n, x0, x1, z0, z1, y = 0.05) => { for (let i = 0; i < n; i++) ctx.person(g, ctx.r, R.lerp(x0, x1, ctx.r()), y, R.lerp(z0, z1, ctx.r())); };
  const buffer = (g, x, z) => { box(g, 0.9, 0.5, 0.12, M.red, x, 0.45, z); for (const s of [-0.3, 0.3]) box(g, 0.1, 0.5, 0.3, M.iron, x + s, 0.3, z); };
  const flag = (g, x, y, z, c, list) => { cyl(g, 0.025, 1.6, M.iron, x, y + 0.8, z); const f = live(box(g, 0.7, 0.4, 0.02, mat(c, 0.6), x + 0.36, y + 1.38, z)); list.push(f); };
  const wave = flags => (dt, time) => flags.forEach((f, i) => { f.rotation.y = Math.sin(time * 2.2 + i) * 0.35; });

  // marshalling yard: a fan of sidings full of standing wagons, a hump cabin and a shunter
  function sidings(town, x, z, ctx, p) {
    const g = base(town, 'Sidings', x, z, p), n = p.tracks || 5, len = p.len || 26, r = R.rng(Math.round(x * 7 + z * 3) >>> 0), kinds = ['box', 'coal', 'log', 'tank', 'box', 'coal'];
    box(g, n * 1.7 + 1, 0.04, len + 2, mat(0x6f6a5c, 1), 0, 0, 0);
    for (let k = 0; k < n; k++) {
      const tx = (k - (n - 1) / 2) * 1.7; track(g, len, tx, -len / 2); buffer(g, tx, len / 2 - 0.1);
      let zc = -len / 2 + 2 + r() * 2;
      if (k === 1) { stock(g, Tr().locomotive({ body: 0x1c1d20, wheel: 0x8a1f1a }), tx, zc + 2); zc += 5.2; }
      while (zc < len / 2 - 3 && r() < 0.86) { const kind = k === n - 1 ? 'coach' : kinds[(r() * 6) | 0]; const o = kind === 'coach' ? Tr().coach([0x7a1f22, 0x23405e, 0x3d5a3a][(r() * 3) | 0]) : Tr().wagon(kind, r); stock(g, o, tx, zc + 1.4); zc += kind === 'coach' ? 4.0 : 2.95; }
    }
    // the throat: converging leads at the near end
    for (let k = 0; k < n; k++) { const tx = (k - (n - 1) / 2) * 1.7; for (const s of [-0.3, 0.3]) beam(g, [tx + s, 0.14, -len / 2], [s, 0.14, -len / 2 - 6], 0.06, M.rail, 0.08); }
    box(g, n * 1.7, 0.08, 6, M.ballast, 0, 0.02, -len / 2 - 3);
    // yard cabin on stilts, lamps on tall masts, shunters
    const cx = n * 0.85 + 1.6; for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.12, 2, 0.12, M.wood, cx + a * 0.6, 1, -len / 2 + b * 0.7);
    box(g, 1.7, 1.2, 2, M.cream, cx, 2.6, -len / 2); box(g, 1.72, 0.5, 2.02, ctx.glow, cx, 2.75, -len / 2).scale.y = 0.45; gable(g, 2, 0.6, 2.4, M.slate, cx, 3.2, -len / 2);
    for (const zz of [-len / 3, 0, len / 3]) for (const s of [-1, 1]) { const mx = s * (n * 0.85 + 0.6); cyl(g, 0.06, 5, M.iron, mx, 2.5, zz); box(g, 0.6, 0.08, 0.3, M.iron, mx - s * 0.3, 5, zz); sph(g, 0.14, ctx.lamp, mx - s * 0.5, 4.9, zz); }
    ctx.lights.push([x, R.height(x, z).h + 4.5, z]);
    if (p.name) sign(g, p.name, 5, cx, 3.9, -len / 2 - 1.22);
    crowd(g, ctx, 8, -n * 0.8, n * 0.8, -len / 2 - 5, -len / 2 - 1);
    bake(g);
  }

  // roundhouse: a full turntable with a ring of stalls, engines nosing out of the doors
  function roundhouse(town, x, z, ctx, p) {
    const g = base(town, 'Roundhouse', x, z, p), stalls = p.stalls || 9, spread = 0.27;
    cyl(g, 3.3, 0.1, M.stone, 0, 0, 0); cyl(g, 3.05, 0.04, mat(0x4a463e, 1), 0, 0.05, 0); cyl(g, 14.5, 0.04, mat(0x6f6a5c, 1), 0, -0.01, 0);
    const table = live(new T.Group()); table.name = 'ExpoTurntable'; table.position.y = 0.08; g.add(table);
    box(table, 1.4, 0.18, 6, M.iron, 0, 0.02, 0); for (const s of [-0.3, 0.3]) box(table, 0.06, 0.08, 6, M.rail, s, 0.16, 0); for (const s of [-1, 1]) { box(table, 0.03, 0.03, 5.6, M.iron, s * 0.66, 0.6, 0); for (let k = -4; k <= 4; k++) box(table, 0.03, 0.5, 0.03, M.iron, s * 0.66, 0.36, k * 0.7); }
    box(table, 0.6, 0.7, 0.6, M.green, 1.0, 0.45, 2.5);
    const onTable = bake(stock(table, Tr().locomotive({ body: 0x1f4a36, wheel: 0x8a1f1a }), 0, 0.3, 0.12));
    for (let k = 0; k < stalls; k++) {
      const arm = new T.Group(); arm.rotation.y = Math.PI + (k - (stalls - 1) / 2) * spread; g.add(arm);
      track(arm, 9.6, 0, 3.1);
      box(arm, 2.9, 3.2, 0.3, M.brick, 0, 1.6, 13); for (const s of [-1, 1]) box(arm, 0.3, 3.2, 6.4, M.brick, s * 1.62, 1.6, 9.9);
      box(arm, 3.5, 0.16, 6.8, M.slate, 0, 3.3, 9.9); box(arm, 3.0, 0.7, 0.24, M.brick, 0, 2.95, 6.7); box(arm, 1.6, 0.6, 0.04, ctx.glow, 0, 2.4, 12.82);
      cyl(arm, 0.2, 1.1, M.iron, 0, 3.9, 10.4); box(arm, 1.4, 0.5, 2.2, M.glass, 0, 3.6, 8.3);
      if (k % 2 === 0) stock(arm, Tr().locomotive({ body: LIVERY[k % 6], wheel: k % 4 ? 0x2a2c2e : 0x8a1f1a }), 0, k % 4 ? 8.6 : 7.2, 0.18, Math.PI);
    }
    // approach roads on the open side, coal stage, water column, ash wagon
    for (const a of [-0.5, 0, 0.5]) { const arm = new T.Group(); arm.rotation.y = a; g.add(arm); track(arm, 10, 0, 3.1); }
    const lead = new T.Group(); lead.rotation.y = 0.5; g.add(lead); stock(lead, Tr().wagon('coal', R.rng(5)), 0, 9); stock(lead, Tr().tender({ body: 0x1c1d20, wheel: 0x2a2c2e }), 0, 6.2);
    cyl(g, 0.09, 2, M.iron, 2.6, 1, 6.5); beam(g, [2.6, 1.95, 6.5], [1.5, 1.95, 6.5], 0.1, M.iron); const heap = sph(g, 1.4, M.coal, -4.5, 0, 7); heap.scale.y = 0.45;
    if (p.name) sign(g, p.name, 7, 0, 4.4, 13.2, Math.PI);
    crowd(g, ctx, 12, -5, 5, 3.5, 8); for (const a of [-1, 1]) ctx.lampPost(g, a * 4, 0.05, 4.5, ctx.lights);
    bake(g);
    let angle = 0, target = 0, hold = 5, k = 0;
    return dt => { hold -= dt; if (hold < 0) { k = (k + 1) % stalls; target = (k - (stalls - 1) / 2) * spread; hold = 8; } angle += R.clamp(target - angle, -dt * 0.14, dt * 0.14); table.rotation.y = angle; };
  }

  // the locomotive parade: famous engines on plinth tracks with name boards, roped off, visitors all round
  function display(town, x, z, ctx, p) {
    const g = base(town, 'LocoParade', x, z, p), n = p.count || 5, names = ['ROCKET', 'FLYING SCOT', 'BIG BOY', 'MALLARD', 'ORIENT', 'GENERAL'];
    box(g, n * 6.4 + 2, 0.06, 7, mat(0xb9ae94, 1), 0, 0, 0);
    for (let k = 0; k < n; k++) {
      const cx = (k - (n - 1) / 2) * 6.4, t = new T.Group(); t.position.set(cx, 0.24, 0); t.rotation.y = Math.PI / 2; g.add(t);
      box(g, 6, 0.3, 1.9, M.stone, cx, 0.15, 0); track(t, 5.6, 0, -2.8); buffer(t, 0, 2.7); buffer(t, 0, -2.7);
      stock(t, Tr().locomotive({ body: LIVERY[k % 6], wheel: [0x8a1f1a, 0x2a2c2e, 0xb8923f][k % 3] }), 0, 0.9, 0.16); if (k % 2) stock(t, Tr().tender({ body: LIVERY[k % 6], wheel: 0x2a2c2e }), 0, -1.75, 0.16);
      sign(g, names[k % 6], 2.4, cx, 0.75, 1.6).rotation.x = -0.5;
      for (const a of [-2.8, 0, 2.8]) for (const b of [-2, 2]) cyl(g, 0.03, 0.6, M.gold, cx + a, 0.33, b); for (const b of [-2, 2]) box(g, 5.6, 0.03, 0.03, M.red, cx, 0.55, b);
    }
    const flags = []; for (let k = 0; k <= n; k++) flag(g, (k - n / 2) * 6.4, 0.05, -3.2, [0xb8322a, 0x2f5a8a, 0xd8b24a][k % 3], flags);
    crowd(g, ctx, n * 9, -n * 3.2, n * 3.2, 2.3, 3.3); crowd(g, ctx, n * 3, -n * 3.2, n * 3.2, -3.2, -2.3);
    for (let k = 0; k < n; k++) ctx.lampPost(g, (k - (n - 1) / 2) * 6.4 + 3.2, 0.05, 2.9, k % 2 ? null : ctx.lights);
    bake(g); return wave(flags);
  }

  // the railway museum: a train-shed hall of iron and glass with engines inside and a clock over the door
  function museum(town, x, z, ctx, p) {
    const g = base(town, 'Museum', x, z, p), w = 16, d = 9;
    box(g, w + 2, 0.2, d + 4, M.stone, 0, 0.1, 0.8);
    for (const s of [-1, 1]) { box(g, w, 3.4, 0.4, M.brick, 0, 1.9, s * d / 2); for (let k = -3; k <= 3; k++) { box(g, 1.2, 1.8, 0.06, ctx.glow, k * 2.2, 2, s * (d / 2 + 0.2)); box(g, 0.3, 3.6, 0.5, M.stone, k * 2.2 + 1.1, 2, s * d / 2); } }
    box(g, 0.4, 3.4, d, M.brick, -w / 2, 1.9, 0);
    // arched glass roof in three bays
    for (let b = -1; b <= 1; b++) { const arch = add(g, K.cached('halfTube', () => new T.CylinderGeometry(1, 1, 1, 18, 1, true, -Math.PI / 2, Math.PI)), M.glass, 0, 3.6, b * 3); arch.rotation.z = Math.PI / 2; arch.scale.set(1.5, w, 1.5); arch.material.side = T.DoubleSide; for (let k = -4; k <= 4; k++) { const rib = add(g, K.cached('rib', () => new T.TorusGeometry(1.5, 0.05, 5, 14, Math.PI)), M.green, k * 2, 3.6, b * 3); rib.rotation.y = Math.PI / 2; } }
    // open east end with three roads running in
    for (let b = -1; b <= 1; b++) { const t = new T.Group(); t.position.set(-w / 2 + 1, 0.2, b * 3); t.rotation.y = Math.PI / 2; g.add(t); track(t, w + 5, 0, 0); stock(t, Tr().locomotive({ body: LIVERY[(b + 4) % 6], wheel: 0x8a1f1a }), 0, 4 + (b + 1) * 2.4, 0.16); stock(t, b ? Tr().coach([0x7a1f22, 0x23405e][(b + 1) / 2], true) : Tr().wagon('box', R.rng(3)), 0, 11 + (b + 1) * 1.5, 0.16); }
    // tower with a clock, entrance, banner
    box(g, 2.6, 7, 2.6, M.brick, -w / 2 - 1.1, 3.5, d / 2 - 1.2); cone(g, 2.1, 1.8, M.slate, -w / 2 - 1.1, 7.9, d / 2 - 1.2).rotation.y = Math.PI / 4;
    const hands = []; for (const s of [-1, 1]) { const f = cyl(g, 0.8, 0.08, M.white, -w / 2 - 1.1, 5.9, d / 2 - 1.2 + s * 1.32); f.rotation.x = Math.PI / 2; const h = live(box(g, 0.06, 0.6, 0.03, M.iron, -w / 2 - 1.1, 5.9, d / 2 - 1.2 + s * 1.38)); hands.push(h); }
    sign(g, p.name || 'RAILWAY MUSEUM', 8, 0, 4.1, d / 2 + 0.25);
    const flags = []; for (const a of [-6, -2, 2, 6]) flag(g, a, 0.2, d / 2 + 2.4, 0xb8322a, flags);
    crowd(g, ctx, 26, -w / 2, w / 2 + 3, d / 2 + 0.6, d / 2 + 2.4, 0.2); for (const a of [-5, 0, 5]) ctx.lampPost(g, a, 0.2, d / 2 + 2.2, a ? null : ctx.lights);
    bake(g); const wv = wave(flags);
    return (dt, time) => { wv(dt, time); hands.forEach(h => { h.rotation.z = -time * 0.1; }); };
  }

  // coaling and watering point: a concrete coaling tower over two roads, a water tower, sand house, ash pit
  function coaling(town, x, z, ctx, p) {
    const g = base(town, 'CoalingTower', x, z, p), conc = mat(0x9a9484, 0.95);
    for (const tx of [-1.1, 1.1]) track(g, 16, tx, -8);
    for (const a of [-2.3, 0, 2.3]) for (const b of [-1.4, 1.4]) box(g, 0.4, 4, 0.4, conc, a, 2, b);
    box(g, 5.4, 3.6, 3.6, conc, 0, 5.8, 0); box(g, 5.8, 0.3, 4, M.slate, 0, 7.75, 0); box(g, 1.4, 1.2, 1.4, conc, 0, 8.5, 0);
    for (const tx of [-1.1, 1.1]) beam(g, [tx, 4, 0], [tx, 2.7, 0.9], 0.5, M.iron, 0.3);
    beam(g, [3.6, 0.2, -5], [1, 8.4, 0], 0.5, M.iron, 0.4); box(g, 1.6, 0.8, 1.6, conc, 3.8, 0.4, -5.4);
    stock(g, Tr().wagon('coal', R.rng(8)), 3.9, -2.2, 0.18); track(g, 6, 3.9, -6);
    stock(g, Tr().locomotive({ body: 0x1c1d20, wheel: 0x2a2c2e }), -1.1, 0.6);
    // water tower and columns
    for (const a of [-1, 1]) for (const b of [-1, 1]) beam(g, [-4.6 + a * 0.9, 0, 5 + b * 0.9], [-4.6 + a * 0.6, 3.4, 5 + b * 0.6], 0.14, M.iron);
    cyl(g, 1.5, 1.9, mat(0x6a3a2a, 0.8), -4.6, 4.4, 5); cone(g, 1.6, 0.6, M.slate, -4.6, 5.65, 5);
    for (const zz of [-6, 5]) { cyl(g, 0.1, 2.2, M.iron, 0, 1.1, zz); beam(g, [0, 2.15, zz], [0.9, 2.15, zz], 0.1, M.iron); }
    box(g, 2, 1.6, 1.6, M.brick, 4.2, 0.8, 4.6); gable(g, 2.3, 0.7, 1.9, M.slate, 4.2, 1.6, 4.6); const sand = sph(g, 0.9, mat(0xd8c08a, 1), 4.2, 0, 6.4); sand.scale.y = 0.45;
    box(g, 0.9, 0.04, 4, mat(0x1a1a1a, 1), 1.1, 0.03, 5.5);
    crowd(g, ctx, 6, -3, 3, 2.4, 7); ctx.lampPost(g, 2.6, 0.05, 2.2, ctx.lights);
    bake(g);
  }

  // signal box with a gantry of semaphores that go up and down
  function signalbox(town, x, z, ctx, p) {
    const g = base(town, 'SignalBox', x, z, p);
    box(g, 4.4, 1.6, 2.2, M.brick, 0, 0.8, 0); box(g, 4.4, 1.4, 2.2, M.cream, 0, 2.3, 0); box(g, 4.44, 0.8, 2.24, ctx.glow, 0, 2.4, 0).scale.set(4.44, 0.7, 2.24); gable(g, 5, 0.9, 2.8, M.slate, 0, 3, 0);
    for (let k = 0; k < 7; k++) box(g, 0.5, 0.06, 0.2, M.wood, 2.5 + k * 0.03, 0.2 + k * 0.23, -0.6 + k * 0.2); box(g, 0.9, 0.06, 1, M.wood, 2.65, 1.62, 0.5);
    sign(g, p.name || 'EXPO JUNCTION', 3, 0, 1.75, 1.12);
    // gantry
    const arms = []; for (const s of [-1, 1]) beam(g, [s * 4.2, 0, -2.4], [s * 4.2, 4.2, -2.4], 0.16, M.iron); box(g, 8.8, 0.25, 0.5, M.iron, 0, 4.3, -2.4); for (let k = -4; k < 4; k++) beam(g, [k * 1.05, 4.2, -2.4], [k * 1.05 + 1.05, 4.6, -2.4], 0.05, M.iron);
    for (let k = -1; k <= 1; k++) { cyl(g, 0.05, 1.6, M.white, k * 2.4, 5.3, -2.4); const a = live(new T.Group()); a.position.set(k * 2.4, 5.9, -2.3); g.add(a); box(a, 0.9, 0.18, 0.04, k ? M.red : mat(0xe0b020, 0.5), 0.4, 0, 0); box(a, 0.12, 0.2, 0.05, M.white, 0.7, 0, 0.01); sph(g, 0.08, ctx.lamp, k * 2.4 - 0.1, 5.7, -2.3); arms.push(a); }
    crowd(g, ctx, 3, -2, 2, 1.4, 2); bake(g);
    return (dt, time) => arms.forEach((a, i) => { a.rotation.z = Math.sin(time * 0.25 + i * 2.1) > 0.3 ? 0.75 : 0; });
  }

  // carriage and wagon works: saw-tooth roofed shops, a traverser carrying a coach sideways, a chimney
  function works(town, x, z, ctx, p) {
    const g = base(town, 'Works', x, z, p);
    box(g, 22, 0.1, 15, mat(0x6f6a5c, 1), 0, 0.02, 0);
    for (let k = 0; k < 4; k++) { const bx = -7.5 + k * 3.6; box(g, 3.6, 3.2, 8, M.brick, bx, 1.6, -3); const rf = gable(g, 3.6, 1.1, 8, M.slate, bx, 3.2, -3); rf.scale.x = 3.6; box(g, 1.5, 2.2, 0.06, k % 2 ? ctx.glow : M.iron, bx, 1.1, 1.03); box(g, 2.6, 0.5, 0.06, M.glass, bx - 0.4, 3.6, 1.0); const t = new T.Group(); t.position.set(bx, 0.03, 1); g.add(t); track(t, 3.2, 0, 0); }
    cyl(g, 0.5, 9, M.brick, 9.4, 4.5, -5, 0.7); cyl(g, 0.55, 0.3, M.stone, 9.4, 9, -5);
    // traverser pit
    box(g, 16, 0.05, 2.6, mat(0x3a3832, 1), -2, 0.04, 5.6); for (const s of [-1, 1]) box(g, 16, 0.06, 0.06, M.rail, -2, 0.1, 5.6 + s);
    const trav = live(new T.Group()); trav.position.set(-2, 0.1, 5.6); g.add(trav); box(trav, 1.6, 0.14, 2.6, M.iron, 0, 0.05, 0); for (const s of [-0.3, 0.3]) box(trav, 0.06, 0.08, 2.6, M.rail, s, 0.16, 0);
    const body = bake(still(Tr().coach(0x3d5a3a))); body.position.y = 0.08; trav.add(body);
    for (let k = 0; k < 4; k++) { const t = new T.Group(); t.position.set(-7.5 + k * 3.6, 0.03, 7); g.add(t); track(t, 3.4, 0, 0); if (k % 2) stock(t, Tr().wagon(k === 1 ? 'box' : 'tank', R.rng(k)), 0, 1.7); }
    // wheel sets, timber, a steam crane
    for (let k = 0; k < 6; k++) { const wx = 7 + (k % 3) * 0.9, wz = 2 + Math.floor(k / 3) * 1.2; for (const s of [-0.3, 0.3]) { const w = cyl(g, 0.3, 0.06, M.iron, wx + s, 0.3, wz); w.rotation.z = Math.PI / 2; } const ax = cyl(g, 0.05, 0.7, M.rail, wx, 0.3, wz); ax.rotation.z = Math.PI / 2; }
    for (let k = 0; k < 8; k++) box(g, 0.3, 0.12, 4, M.wood, 7 + (k % 4) * 0.34, 0.1 + Math.floor(k / 4) * 0.13, 6.5);
    sign(g, p.name || 'CARRIAGE WORKS', 7, -2, 4.6, 1.06);
    crowd(g, ctx, 12, -9, 6, 2, 4.2); for (const a of [-8, 0, 8]) ctx.lampPost(g, a, 0.05, 3.4, a ? null : ctx.lights);
    bake(g);
    return (dt, time) => { trav.position.x = -2 + Math.sin(time * 0.12) * 5.4; };
  }

  // exhibition hall: a glass pavilion with a dome, banners, a ticket gate and a brass band
  function pavilion(town, x, z, ctx, p) {
    const g = base(town, 'Pavilion', x, z, p);
    cyl(g, 6.2, 0.2, M.stone, 0, 0.1, 0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cyl(g, 0.14, 3.4, M.white, Math.cos(a) * 4.2, 1.9, Math.sin(a) * 4.2); const w = box(g, 2.1, 2.6, 0.05, k % 3 ? M.glass : ctx.glow, Math.cos(a + 0.26) * 4.1, 1.7, Math.sin(a + 0.26) * 4.1); w.rotation.y = -(a + 0.26) + Math.PI / 2; }
    cyl(g, 4.5, 0.3, M.white, 0, 3.7, 0); const dome = sph(g, 3.6, M.glass, 0, 3.8, 0); dome.scale.y = 0.62; cyl(g, 0.5, 0.8, M.gold, 0, 6.3, 0); sph(g, 0.3, M.gold, 0, 6.9, 0);
    // a little engine under the dome on a turning plinth
    const turn = live(new T.Group()); turn.position.y = 0.2; g.add(turn); cyl(turn, 2.3, 0.3, M.wood, 0, 0.15, 0); const l = bake(still(Tr().locomotive({ body: 0x6a1f1c, wheel: 0xb8923f }))); l.position.set(0, 0.34, 0.2); turn.add(l);
    // gate
    for (const s of [-1, 1]) box(g, 0.5, 3.4, 0.5, M.brick, s * 2.4, 1.7, 7.6); box(g, 5.6, 0.6, 0.5, M.brick, 0, 3.7, 7.6); sign(g, p.name || 'RAILWAY EXPO', 5, 0, 3.7, 7.87, 0, '#7a1f22');
    for (const s of [-1.2, 1.2]) box(g, 0.8, 1, 0.8, M.green, s, 0.5, 7.2);
    const flags = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; flag(g, Math.cos(a) * 6, 0.2, Math.sin(a) * 6, [0xb8322a, 0x2f5a8a, 0xd8b24a, 0x3f7a4a][k % 4], flags); }
    // bandstand
    cyl(g, 1.4, 0.4, M.wood, -6.5, 0.2, 5); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl(g, 0.04, 1.8, M.white, -6.5 + Math.cos(a) * 1.25, 1.3, 5 + Math.sin(a) * 1.25); } cone(g, 1.6, 0.8, M.red, -6.5, 2.6, 5); crowd(g, ctx, 6, -7.2, -5.8, 4.4, 5.6, 0.4);
    crowd(g, ctx, 40, -5, 5, 5, 9, 0.05); for (const a of [-3.6, 3.6]) ctx.lampPost(g, a, 0.05, 6.4, ctx.lights);
    bake(g); const wv = wave(flags);
    return (dt, time) => { wv(dt, time); turn.rotation.y += dt * 0.25; };
  }

  // the station hotel
  function hotel(town, x, z, ctx, p) {
    const g = base(town, 'Hotel', x, z, p);
    box(g, 9, 5.2, 4, M.cream, 0, 2.6, 0); for (const s of [-1, 1]) { box(g, 2.2, 6.4, 4.4, M.cream, s * 3.6, 3.2, 0); cone(g, 1.9, 1.6, M.slate, s * 3.6, 7.2, 0).rotation.y = Math.PI / 4; }
    const rf = gable(g, 9.2, 1.4, 4.4, mat(0x5b3a2e, 0.8), 0, 5.2, 0);
    for (let f = 0; f < 4; f++) for (let k = -5; k <= 5; k++) if (Math.abs(k) !== 0 || f) box(g, 0.45, 0.7, 0.05, (k * 7 + f * 3) % 4 ? ctx.glow : M.iron, k * 0.78, 0.9 + f * 1.2, 2.03 + (Math.abs(k) > 3 ? 0.2 : 0));
    box(g, 3, 0.1, 1.6, M.green, 0, 1.7, 2.7); for (const s of [-1.3, 1.3]) cyl(g, 0.06, 1.7, M.gold, s, 0.85, 3.3); box(g, 1, 1.5, 0.06, M.wood, 0, 0.75, 2.04);
    sign(g, p.name || 'STATION HOTEL', 5, 0, 5.6, 2.06);
    for (const s of [-1, 1]) { cyl(g, 0.25, 0.9, M.brick, s * 2, 6.4, -0.8); }
    crowd(g, ctx, 10, -4, 4, 2.6, 4); for (const a of [-4, 4]) ctx.lampPost(g, a, 0.05, 3.4, ctx.lights);
    bake(g);
  }

  // a garden railway: a ride-on miniature train going round a pond with children aboard
  function minirail(town, x, z, ctx, p) {
    const g = base(town, 'MiniRailway', x, z, p), rad = p.rad || 4.6;
    cyl(g, rad + 1.6, 0.06, mat(0x6f9a4a, 1), 0, 0, 0); cyl(g, rad - 1.6, 0.05, mat(0x4a86a0, 0.2, 0.3), 0, 0.03, 0);
    for (const s of [-0.12, 0.12]) { const ring = add(g, new T.TorusGeometry(rad + s, 0.025, 4, 64), M.rail, 0, 0.1, 0); ring.rotation.x = Math.PI / 2; }
    for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, t = box(g, 0.5, 0.04, 0.1, M.tie, Math.cos(a) * rad, 0.06, Math.sin(a) * rad); t.rotation.y = -a; }
    // little station, tunnel, signal, bridge over the pond inlet
    box(g, 2.4, 0.12, 0.8, M.stone, 0, 0.1, rad + 0.9); box(g, 1.4, 0.9, 0.5, M.cream, 0, 0.6, rad + 1.3); gable(g, 1.7, 0.4, 0.8, M.red, 0, 1.05, rad + 1.3);
    const tun = add(g, new T.TorusGeometry(0.55, 0.22, 6, 12, Math.PI), M.stone, -rad, 0.08, 0); const hill = sph(g, 1.3, mat(0x5f8a44, 1, 0, { flatShading: true }), -rad - 0.2, 0, 0); hill.scale.set(1, 0.7, 1.5);
    const cars = []; for (let k = 0; k < 5; k++) { const c = live(new T.Group()); g.add(c); if (!k) { box(c, 0.3, 0.26, 0.66, M.green, 0, 0.3, 0); const b = cyl(c, 0.12, 0.44, M.iron, 0, 0.42, 0.1); b.rotation.x = Math.PI / 2; cyl(c, 0.05, 0.22, M.gold, 0, 0.62, 0.24); } else { box(c, 0.34, 0.16, 0.62, [M.red, M.wood][k % 2], 0, 0.24, 0); ctx.person(c, ctx.r, 0, 0.22, 0.1); c.children[c.children.length - 1].scale.setScalar(0.7); } cars.push(c); }
    crowd(g, ctx, 14, -2.4, 2.4, rad + 1.7, rad + 2.6); ctx.lampPost(g, 1.8, 0.05, rad + 1.6, ctx.lights);
    bake(g);
    let a = 0; return dt => { a += dt * 0.5; cars.forEach((c, k) => { const b = a - k * 0.17; c.position.set(Math.cos(b) * rad, 0, Math.sin(b) * rad); c.rotation.y = -b; }); };
  }

  // a footbridge and level crossing gates are the small things every layout has
  function footbridge(town, x, z, ctx, p) {
    const line = R.lines.find(l => l.id === p.line) || R.lines[0], q = line.samples[R.nearest(line, x, z).i], g = new T.Group(); g.name = 'Footbridge'; g.position.set(q.x, q.y - R.BED, q.z); g.rotation.y = Math.atan2(q.tx, q.tz) - Math.PI / 2; town.add(g);
    const span = p.span || 5.5, h = 3.4;
    for (const s of [-1, 1]) { for (const b of [-0.55, 0.55]) beam(g, [b, 0, s * span / 2], [b, h, s * span / 2], 0.12, M.green); for (let k = 0; k < 12; k++) box(g, 1.1, 0.06, 0.3, M.wood, s > 0 ? 0.55 + 0.55 + k * 0.28 - 0.55 : -(0.55 + k * 0.28), h - k * 0.28, s * (span / 2 + 0.0)); }
    box(g, 1.2, 0.1, span, M.wood, 0, h, 0); for (const b of [-0.58, 0.58]) { box(g, 0.04, 0.04, span, M.green, b, h + 0.9, 0); for (let k = -6; k <= 6; k++) beam(g, [b, h, k * span / 13], [b, h + 0.9, (k + 0.5) * span / 13], 0.03, M.green); }
    box(g, 1.3, 0.06, span + 0.2, M.slate, 0, h + 2, 0); for (const s of [-1, 1]) for (const b of [-0.58, 0.58]) cyl(g, 0.03, 1.1, M.green, b, h + 1.45, s * span / 2.2);
    crowd(g, ctx, 3, -0.3, 0.3, -span / 2.4, span / 2.4, h + 0.05); bake(g);
  }

  // a tall water tank on a brick tower with a windpump, as on a desert main line
  function windpump(town, x, z, ctx, p) {
    const g = base(town, 'Windpump', x, z, p);
    for (const a of [-1, 1]) for (const b of [-1, 1]) beam(g, [a * 0.8, 0, b * 0.8], [a * 0.2, 5, b * 0.2], 0.08, M.iron); for (const y of [1.5, 3]) for (const a of [-1, 1]) beam(g, [a * (0.8 - y * 0.12), y, -(0.8 - y * 0.12)], [a * (0.8 - y * 0.12), y, 0.8 - y * 0.12], 0.05, M.iron);
    const fan = live(new T.Group()); fan.position.set(0, 5.1, 0.35); g.add(fan); for (let k = 0; k < 12; k++) { const b = box(fan, 0.16, 0.9, 0.02, M.white, 0, 0.55, 0); const h = new T.Group(); h.rotation.z = k / 12 * Math.PI * 2; fan.add(h); h.add(b); }
    box(g, 0.9, 0.5, 0.02, M.red, 0, 5.1, -0.8);
    cyl(g, 1.2, 1.6, M.wood, 2.4, 2.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.14, 1.8, 0.14, M.wood, 2.4 + a * 0.7, 0.9, b * 0.7);
    bake(g); return dt => { fan.rotation.z += dt * 2.2; };
  }

  Object.assign(R.models, { sidings, roundhouse, display, museum, coaling, signalbox, works, pavilion, hotel, minirail, footbridge, windpump });
})();
